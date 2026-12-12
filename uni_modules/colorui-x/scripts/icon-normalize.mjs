// 职责：读 icons-vendor/iconpark/icons.json，按选择表把指定图标转成「单色实心轮廓」SVG 落进 icons/。
// 用法（仓库根执行）：
//   node colorui-x/uni_modules/colorui-x/scripts/icon-normalize.mjs --select <tsv> [--out <iconsDir>] [--dry]
// 选择表列：name<TAB>iconpark:<name 或 id><TAB>outline|filled<TAB>note
// 风格映射（实测 IconPark 的三风格共用一份几何）：
//   outline ⇒ 丢掉所有 fill，每个图元只按描边加粗成墨块（同向并集）
//   filled  ⇒ 外件（stroke=black / fill=#2F88FF|black|#43CCF8）取「填充 ∪ 描边外沿」成实心，
//             内件（stroke=white / fill=white）变白 ⇒ 成孔
// 绕向：装配时按「外件=顺、内件=逆」定死，同向重叠天然并集、反向重叠天然挖孔（nonzero）；
// 几何只用来抓两类源病灶——孔叠孔（交叠处绕数 −2 又被填黑 ⇒ 并成单块）、孔出墨（白块伸出墨外 ⇒ 报旗交目检）。
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { canonicalNames, CENTER, GRID, ICONS_DIR, readRetired } from './icon-contract.mjs'
import {
	applyMatrix, band, expandClosed, flatten, insidePoly, parsePath, parseTransform, ribbon, shapeArea, shapeBBox, shapeCircle, shapeEllipse, shapeLine,
	shapeRect, shapesToD, shrinkClosed, toCanvas, reverseShape, booleanMask, withSign
} from './icon-geom.mjs'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const VENDOR = path.join(HERE, '..', 'icons-vendor', 'iconpark')
const SRC_STROKE = 4
const CANVAS = toCanvas()
// 孔并集的网格步长（1024 画布上 2 单位 ≈ 32 px 图标里的 0.06 px，肉眼不可见），同时当抽稀容差
const HOLE_UNION_STEP = 2

// ---------- 源解析 ----------
const ATTR = /([\w:|-]+)\s*=\s*"([^"]*)"/g

function attrsOf(chunk) {
	const a = {}
	let m
	ATTR.lastIndex = 0
	while ((m = ATTR.exec(chunk))) a[m[1]] = m[2]
	return a
}

/** SVG 串 → 扁平图元列表（展开 g，携带累积 transform；defs/clipPath/mask 里的东西不收） */
export function parseSvg(svg) {
	const els = []
	const stack = [[1, 0, 0, 1, 0, 0]]
	const TOK = /<(\/?)(svg|g|path|rect|circle|line|ellipse|polygon|polyline|defs|clipPath|mask)([^>]*?)(\/?)>/g
	let t
	while ((t = TOK.exec(svg))) {
		const closing = t[1] === '/'
		const tag = t[2]
		const a = attrsOf(t[3])
		if (tag === 'svg') continue
		if (tag === 'defs' || tag === 'clipPath' || tag === 'mask') {
			if (!closing && t[4] !== '/') stack.push(null)
			else if (closing) stack.pop()
			continue
		}
		if (tag === 'g') {
			if (closing) stack.pop()
			else {
				const parent = stack[stack.length - 1]
				stack.push(a.transform ? mulM(parent, parseTransform(a.transform)) : parent)
			}
			continue
		}
		const parent = stack[stack.length - 1]
		if (!parent) continue // 落在 defs 里
		const tf = a.transform ? mulM(parent, parseTransform(a.transform)) : parent
		els.push({ tag, a, tf, selfClosed: t[4] === '/' })
	}
	return els
}

function mulM(a, b) {
	return [
		a[0] * b[0] + a[2] * b[1],
		a[1] * b[0] + a[3] * b[1],
		a[0] * b[2] + a[2] * b[3],
		a[1] * b[2] + a[3] * b[3],
		a[0] * b[4] + a[2] * b[5] + a[4],
		a[1] * b[4] + a[3] * b[5] + a[5]
	]
}

// IconPark 全量填色词表（实测 2658 枚）：#2f88ff 主色 2719、black 314、#43ccf8 次色 207 = 墨；white 273 = 孔。
// 比色前先 toLowerCase：源里写的是大写 #2F88FF，早期版本拿大写串查表恒不命中，实心块被整批误判成孔。
const INK_FILLS = new Set(['#2f88ff', '#43ccf8', 'black', '#000', '#000000'])

/** 图元 → 几何（已落到 1024 画布）+ 角色 */
export function elementParts(el, base = CANVAS) {
	const a = el.a
	// 点在图元局部系：先 el.tf（局部→源 48 网格），再 base（源→1024 画布）
	const m = mulM(base, el.tf)
	const num = (v) => (v == null || v === '' ? 0 : Number(v))
	const stroke = (a.stroke || 'none').toLowerCase()
	const fill = (a.fill == null ? 'none' : a.fill).toLowerCase()
	const w = Number(a['stroke-width'] == null ? SRC_STROKE : a['stroke-width'])
	const cap = a['stroke-linecap'] === 'butt' || a['stroke-linecap'] === 'square' ? 'butt' : 'round'
	let shapes = []
	if (el.tag === 'path') shapes = parsePath(a.d, m)
	else if (el.tag === 'circle') shapes = [shapeCircle(num(a.cx), num(a.cy), num(a.r), m)]
	else if (el.tag === 'ellipse') shapes = [shapeEllipse(num(a.cx), num(a.cy), num(a.rx), num(a.ry), m)]
	else if (el.tag === 'rect') shapes = [shapeRect(num(a.x), num(a.y), num(a.width), num(a.height), num(a.rx), m)]
	else if (el.tag === 'line') shapes = [shapeLine(num(a.x1), num(a.y1), num(a.x2), num(a.y2), m)]
	else if (el.tag === 'polygon' || el.tag === 'polyline') {
		const nums = (a.points || '').trim().split(/[\s,]+/).map(Number)
		const pts = []
		for (let i = 0; i + 1 < nums.length; i += 2) pts.push(nums[i] + ' ' + nums[i + 1])
		if (pts.length) shapes = parsePath('M' + pts.join('L') + (el.tag === 'polygon' ? 'Z' : ''), m)
	}
	shapes = shapes.filter((s) => s.segs.length > 0)
	if (shapes.length === 0) return null
	// 白描边优先于填色：IconPark 的 filled 用 stroke="white" 表示「这块从背后抠出来」，
	// 只按 fill 判色会把抠图块当成墨（如 checkbox 的浅蓝内方块 ⇒ 整枚糊成实心方块）。
	const role = stroke === 'black' || (INK_FILLS.has(fill) && stroke !== 'white') ? 'outer' : 'inner'
	// 描边宽度随图元自身 scale 一起放大：矩阵是相似变换时 hypot(m01,m11) 即合成线度
	return { shapes, w: w * Math.hypot(m[0], m[1]), cap, fill: fill !== 'none', stroke: stroke !== 'none', role, evenodd: (a['fill-rule'] || '').toLowerCase() === 'evenodd' }
}

// ---------- 绕向定奇偶 + 孔重叠修复 ----------
/** 两闭合轮廓是否真重叠（非嵌套）：两侧各取 ~24 点，任一侧 ≥2 点落入对方才算，切点/共点不算 */
const overlaps = (pa, pb) => {
	const step = (a) => Math.max(1, Math.floor(a.length / 24))
	const hits = (inner, outer) => {
		let c = 0
		const s = step(inner)
		for (let i = 0; i < inner.length; i += s) if (insidePoly(outer, inner[i])) c++
		return c
	}
	return hits(pa, pb) >= 2 || hits(pb, pa) >= 2
}

/** 多点采样（每块轮廓 ~24 点）：嵌套与重叠判定都用投票，避开描边之间的共点/切点 */
const samplePts = (poly) => {
	const step = Math.max(1, Math.floor(poly.length / 24))
	const pts = []
	for (let i = 0; i < poly.length; i += step) pts.push(poly[i])
	return pts
}

/**
 * 绕向以装配时定好的符号为准：同向轮廓重叠 = 并集，反向重叠 = 挖孔，nonzero 天然成立，
 * 所以「笔画压住圆环」这类部分重叠不会被误判成孔（那是几何奇偶算法的死穴）。
 * 几何只用来抓 IconPark 源数据里 nonzero 表达不了的三类病灶：
 *   孔叠孔 —— 两块孔交叠处绕数 −2 ⇒ 又被填黑
 *   孔出墨 —— 白块有一部分伸出墨外 ⇒ 伸出段绕数 −1 ≠ 0 ⇒ 在字形上刷出不该存在的黑渣
 *   孔里画白环 —— 环心净绕数 −1 ⇒ 抠出来的洞又被填成黑心
 * 任一条命中就整枚按净绕数网格重描（booleanMask），只报旗不猜形状。
 */
export function assignWinding(contours) {
	const flags = []
	const polys = contours.map((s) => flatten(s, 16))
	const isHole = contours.map((s) => shapeArea(s) < 0)

	// 孔按重叠关系聚簇（含完全被另一孔包含的退化情形）
	const holes = isHole.map((h, i) => (h ? i : -1)).filter((i) => i >= 0)
	const seen = new Set()
	const clusters = []
	for (const i of holes) {
		if (seen.has(i)) continue
		const group = [i]
		seen.add(i)
		for (const j of holes) {
			if (seen.has(j)) continue
			if (group.some((g) => overlaps(polys[g], polys[j]))) {
				group.push(j)
				seen.add(j)
			}
		}
		clusters.push(group)
	}

	// 孔叠孔 = nonzero 表达不了的形态（交叠处绕数 −2 又被填黑）；先只记旗，末尾整枚走网格重描
	for (const g of clusters) if (g.length > 1) flags.push('孔叠孔' + g.length + '块')

	const out = contours
	// 孔要落在「加它之前本来就被填满」的地方才有意义：绕数按全部成品轮廓算，不看包围盒（镂空里的白块绕数为 0）
	const done = out.map((s) => flatten(s, 16))
	const sample = done.map(samplePts)
	const windAt = (p, k) => {
		let w = 0
		done.forEach((poly, j) => {
			if (j === k || !insidePoly(poly, p)) return
			w += shapeArea(out[j]) > 0 ? 1 : -1
		})
		return w
	}
	const kept = []
	let messy = false
	out.forEach((s, k) => {
		if (shapeArea(s) >= 0) {
			kept.push(s)
			return
		}
		const pts = sample[k]
		const carved = pts.filter((p) => windAt(p, k) !== 0).length
		if (carved === 0) {
			// 白块整块落在镂空/背景上：本来就看不见，留着反而会在空处刷出黑渣 ⇒ 弃
			flags.push('白块在墨外,弃' + pts.length + '点')
			return
		}
		if (carved < pts.length) {
			flags.push('孔出墨' + (pts.length - carved) + '点')
			messy = true
		}
		kept.push(s)
	})

	// 「孔里再画一圈白」也一样：环心净绕数 −1+1−1=−1 ⇒ 刷成黑心。凡有冲突就整枚按净绕数重描
	if (messy || clusters.some((g) => g.length > 1)) {
		const redo = booleanMask(kept, HOLE_UNION_STEP, HOLE_UNION_STEP)
		if (redo.length) {
			flags.push('网格重描' + redo.length + '块')
			return { list: redo, flags }
		}
	}

	// 开口轮廓（理论上只剩退化情形）在字体里必须闭合，符号按装配时定的绕向原样保留
	return { list: kept.map((s) => (s.closed === false ? { closed: true, segs: s.segs } : s)), flags }
}

/** 填充路径按 SVG 规约自动闭合：IconPark 大量实心块（如微信气泡）末尾不写 Z，只有描边才区分开/闭 */
const asClosed = (s) => (s.closed ? s : { closed: true, segs: s.segs })

/**
 * 同一 path 里多块闭合子形的墨/孔归属：按「被同组其他块严格包含（采样点全落内）」的层数定奇偶。
 * 分离的两块实心 ⇒ 都是墨；套进去的那块 ⇒ 是孔。IconPark 的实心圆点绕向随手（常逆时针），故不能看源符号。
 */
function fillRoles(shapes) {
	const closed = shapes.map(asClosed)
	const polys = closed.map((s) => flatten(s, 16))
	const pts = polys.map(samplePts)
	return closed.map((s, i) => {
		let n = 0
		polys.forEach((poly, j) => {
			if (j !== i && pts[i].every((p) => insidePoly(poly, p))) n++
		})
		return { shape: s, ink: n % 2 === 0 }
	})
}

// ---------- 主题装配 ----------
export function buildShapes(parts, theme) {
	const contours = []
	for (const p of parts) {
		if (!p) continue
		const h = p.w / 2
		const eh = p.stroke ? h : 0 // 无描边的实心块不外扩，保持 IconPark 原本的粗细
		const open = (s, cw) => contours.push(ribbon(s, p.w, p.cap, cw))
		if (theme === 'outline') {
			// 线稿：有描边的只看描边（填色一律丢掉）；纯填充块（实心圆点）按嵌套层数定墨孔
			if (p.stroke) {
				for (const s of p.shapes) {
					if (s.closed) contours.push(...band(s, p.w))
					else open(s, true)
				}
			} else if (p.fill) {
				for (const f of fillRoles(p.shapes)) contours.push(withSign(f.shape, f.ink))
			}
			continue
		}
		// filled・外件：填充块成实心，同 path 内套进去的子形成自己的孔
		if (p.role === 'outer') {
			if (p.fill) {
				for (const f of fillRoles(p.shapes)) contours.push(f.ink ? expandClosed(f.shape, eh) : reverseShape(shrinkClosed(f.shape, eh)))
			} else if (p.stroke) {
				for (const s of p.shapes) {
					if (s.closed) contours.push(...band(s, p.w))
					else open(s, true)
				}
			}
			continue
		}
		// filled・内件：白 = 孔。白环整块取反（外沿逆时针挖孔、内沿顺时针把环心还回绕数 1，
		// 只翻外沿会把环心做成 −2 又刷成黑心）；白实心块按层数反着定，套进去的子形还原成墨。
		if (p.fill) {
			for (const f of fillRoles(p.shapes)) contours.push(f.ink ? reverseShape(expandClosed(f.shape, eh)) : shrinkClosed(f.shape, eh))
		} else if (p.stroke) {
			for (const s of p.shapes) {
				if (s.closed) contours.push(...band(s, p.w).map((x) => reverseShape(x)))
				else open(s, false)
			}
		}
	}
	return contours
}

/** 一枚 IconPark 图元表 → 目标轮廓 + 读数；rot 为画布中心整枚旋转（IconPark 缺某朝向的同形图标时用，如三角只画朝上） */
export function renderIcon(entry, theme, rot = 0) {
	const els = parseSvg(entry.svg)
	const base = rot ? mulM(parseTransform('rotate(' + rot + ' ' + CENTER + ' ' + CENTER + ')'), CANVAS) : CANVAS
	const parts = els.map((el) => elementParts(el, base)).filter(Boolean)
	if (!parts.length) throw new Error('无可用图元：' + entry.name)
	const contours = buildShapes(parts, theme)
	if (!contours.length) throw new Error('装配后无轮廓：' + entry.name + ' theme=' + theme)
	const wound = assignWinding(contours)
	// IconPark 的填充占位 path 常写成 `M4 29H44H4Z`（去而复返的一条线）：nonzero 下净面积为 0，一墨不产生，
	// 留在字体里只添字节，并被图标闸判成「零面积子路径」⇒ 装配末了统一摘掉，块数记进旗备查。
	let list = wound.list.filter((s) => Math.abs(shapeArea(s)) > 1e-6)
	const dropped = wound.list.length - list.length
	if (dropped > 0) wound.flags.push('剔除零面积' + dropped + '块')
	if (!list.length) throw new Error('剔除零面积后无墨：' + entry.name + ' theme=' + theme)
	let bb = contourBounds(list)
	// 个别 IconPark 图元用 matrix 把子图形放大到 viewBox 外（github 跨到 52 单位）：整枚绕画布中心缩回框内，
	// 缩完仍出界就把墨块中心对到画布中心。绕中心缩放不改拓扑，孔/墨关系与 flags 读数照旧有效。
	if (bb.x0 < 0 || bb.y0 < 0 || bb.x1 > GRID || bb.y1 > GRID) {
		const k = Math.min(1008 / (bb.x1 - bb.x0), 1008 / (bb.y1 - bb.y0), 1)
		const m = [k, 0, 0, k, CENTER * (1 - k), CENTER * (1 - k)]
		list = list.map((s) => applyMatrix(s, m))
		bb = contourBounds(list)
		if (bb.x0 < 0 || bb.y0 < 0 || bb.x1 > GRID || bb.y1 > GRID) {
			const dx = CENTER - (bb.x0 + bb.x1) / 2
			const dy = CENTER - (bb.y0 + bb.y1) / 2
			list = list.map((s) => applyMatrix(s, [1, 0, 0, 1, dx, dy]))
			bb = contourBounds(list)
		}
		wound.flags.push('整枚缩回画布')
	}
	const flags = [...new Set(wound.flags)]
	const skipped = els.length - parts.length
	if (skipped > 0) flags.push('跳过图元' + skipped)
	return { d: shapesToD(list), contours: list.length, flags, bytes: 0, bbox: bb }
}

function contourBounds(list) {
	let x0 = Infinity
	let y0 = Infinity
	let x1 = -Infinity
	let y1 = -Infinity
	for (const s of list) {
		const b = shapeBBox(s)
		x0 = Math.min(x0, b.x0)
		y0 = Math.min(y0, b.y0)
		x1 = Math.max(x1, b.x1)
		y1 = Math.max(y1, b.y1)
	}
	return { x0, y0, x1, y1 }
}

// ---------- 选择表 ----------
/** 列：name<TAB>iconpark:<name 或 id><TAB>outline|filled<TAB>族<TAB>note<TAB>rot（可选，整枚绕画布中心旋转的度数） */
export function readSelect(file) {
	return readFileSync(file, 'utf8')
		.replace(/^﻿/, '')
		.split(/\r?\n/)
		.filter((l) => l.trim() !== '' && !l.startsWith('#'))
		.map((l, i) => {
			const [name, src, theme = 'outline', family = '未归族', note = '', rot = ''] = l.split('\t')
			const m2 = /^iconpark:(.+)$/.exec((src || '').trim())
			if (!m2) throw new Error('选择表第 ' + (i + 1) + ' 行源不是 iconpark:：' + l)
			if (!/^(outline|filled)$/.test(theme)) throw new Error('选择表第 ' + (i + 1) + ' 行风格非法：' + theme)
			const deg = rot == null || String(rot).trim() === '' ? 0 : Number(String(rot).trim())
			if (!Number.isFinite(deg)) throw new Error('选择表第 ' + (i + 1) + ' 行 rot 非法：' + rot)
			return { name: name.trim(), src: m2[1].trim(), theme, family: family.trim() || '未归族', note: note.trim(), rot: deg }
		})
}

export function loadIndex() {
	const rows = JSON.parse(readFileSync(path.join(VENDOR, 'icons.json'), 'utf8'))
	const byName = new Map()
	const byId = new Map()
	for (const r of rows) {
		byName.set(r.name, r)
		byId.set(String(r.id), r)
	}
	return { rows, byName, byId }
}

function arg(name, dflt) {
	const i = process.argv.indexOf('--' + name)
	return i > -1 && process.argv[i + 1] ? process.argv[i + 1] : dflt
}

function svgFile(d) {
	return '<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024">\n\t<path d="' + d + '"/>\n</svg>\n'
}

/**
 * 行状态三档：退役名册优先（码点永久封存，见 icons/retired.tsv），其次本跑出图的 active，其余 todo。
 * retired 必须在 active 之前判 —— 退役项若还留在选择表里，会被出图分支顶成 active，名册等于没生效。
 */
export function rowStatus(name, ok, retired) {
	if (retired.has(name)) return 'retired'
	return ok.has(name) ? 'active' : 'todo'
}

/** manifest.tsv 是 icons/ 的派生物：顺序与码点由 icon.css 的 296 条契约序决定，只有出图的行标 active */
function writeManifest(outDir, contract, selByName, report) {
	const ok = new Set(report.filter((r) => r.d).map((r) => r.name))
	const retired = new Map(readRetired().map((r) => [r.name, r]))
	const lines = ['#name\tcodepoint\tfamily\tstatus\tnote\tadded']
	contract.forEach((name, i) => {
		const s = selByName.get(name)
		const r = retired.get(name)
		const status = rowStatus(name, ok, retired)
		const note = r ? 'retired:' + r.date + (r.reason ? ' ' + r.reason : '') : (s ? 'iconpark:' + s.src + ' ' + s.theme + (s.note ? ' ｜' + s.note : '') : '')
		lines.push([name, (0xe000 + i).toString(16).toUpperCase(), s ? s.family : '未归族', status, note, '0.1.0'].join('\t'))
	})
	writeFileSync(path.join(outDir, 'manifest.tsv'), lines.join('\n') + '\n')
	return lines.slice(1)
}

/** 选源助手：按关键词（英文子串 / 中文标题或标签）列候选，供选择表逐枚点名 */
function findMode(keywords) {
	const { rows } = loadIndex()
	const hit = (r, kw) => r.name.toLowerCase().includes(kw) || (r.title || '').includes(kw) || (r.tag || []).some((t) => t.includes(kw))
	for (const kw of keywords) {
		const k = kw.trim().toLowerCase()
		if (!k) continue
		const list = rows.filter((r) => hit(r, k)).slice(0, 18)
		console.log('## ' + kw + ' → ' + list.length + ' 枚' + (rows.filter((r) => hit(r, k)).length > list.length ? '（截断）' : ''))
		for (const r of list) console.log('\ticonpark:' + r.name + '\t' + r.title + '\t[' + r.categoryCN + ']\t' + (r.tag || []).slice(0, 6).join('/'))
	}
}

function main() {
	const findIdx = process.argv.indexOf('--find')
	if (findIdx > -1 && process.argv[findIdx + 1]) return findMode(process.argv[findIdx + 1].split(','))
	const selectPath = arg('select', null)
	if (!selectPath) {
		console.error('用法：node icon-normalize.mjs --select <tsv> [--out <iconsDir>] [--dry]')
		process.exit(2)
	}
	const outDir = path.resolve(arg('out', ICONS_DIR))
	const dry = process.argv.includes('--dry')
	const { byName, byId } = loadIndex()
	const sel = readSelect(path.resolve(selectPath))
	const contract = canonicalNames()
	const known = new Set(contract)
	for (const s of sel) {
		if (!known.has(s.name)) throw new Error('选择表里的名字不在 icon.css 的 ' + contract.length + ' 条契约内：' + s.name)
	}
	const selByName = new Map(sel.map((s) => [s.name, s]))
	if (!dry && !existsSync(outDir)) mkdirSync(outDir, { recursive: true })

	const report = []
	let bad = 0
	for (const s of sel) {
		const entry = byName.get(s.src) || byId.get(s.src)
		if (!entry) {
			bad++
			report.push({ name: s.name, src: s.src, theme: s.theme, family: s.family, contours: 0, bytes: 0, flags: ['查无此图'], note: s.note })
			continue
		}
		try {
			const r = renderIcon(entry, s.theme, s.rot)
			if (!dry) writeFileSync(path.join(outDir, s.name + '.svg'), svgFile(r.d))
			report.push({ name: s.name, src: entry.name, theme: s.theme, family: s.family, contours: r.contours, bytes: r.d.length, d: r.d, flags: r.flags, note: s.note })
		} catch (err) {
			bad++
			report.push({ name: s.name, src: s.src, theme: s.theme, family: s.family, contours: 0, bytes: 0, flags: ['异常:' + (err && err.message ? err.message : err)], note: s.note })
		}
	}

	let manifestRows = []
	let flagged = 0
	if (!dry) {
		manifestRows = writeManifest(outDir, contract, selByName, report)
		writeFileSync(
			path.join(outDir, 'report.tsv'),
			['#name\tsrc\ttheme\tfamily\t轮廓\td字节\tflags\tnote', ...report.map((r) => [r.name, r.src, r.theme, r.family, r.contours, r.bytes, r.flags.join(' '), r.note].join('\t'))].join('\n') + '\n'
		)
	}

	const okRows = report.filter((r) => r.d)
	const total = okRows.reduce((acc, r) => acc + r.bytes, 0)
	const avg = Math.round(total / Math.max(1, okRows.length))
	flagged = okRows.filter((r) => r.flags.length).length
	console.log('归一化 ' + report.length + ' 枚 → ' + (dry ? '(dry-run，未落盘)' : outDir))
	console.log('d 串合计 ' + total.toLocaleString('en-US') + ' B；单枚均 ' + avg + ' B；外推 296 枚路径文本 ≈ ' + Math.round(((avg * 296) / 1024)) + ' KB')
	if (!dry) {
		// 行态一律从落盘的 manifest 现读（active/todo 用 report 反推在退役名册生效时会算错：退役行不在 report 里）
		const c = { active: 0, retired: 0, todo: 0 }
		for (const l of manifestRows) c[l.split('\t')[3]] = (c[l.split('\t')[3]] || 0) + 1
		console.log('manifest ' + manifestRows.length + ' 行（active ' + c.active + ' / retired ' + c.retired + ' / todo ' + c.todo + '）；带 flag ' + flagged + ' 枚')
	}
	console.log('')
	console.log(['name', 'src', 'theme', 'family', '轮廓', 'd字节', 'flags'].join('\t'))
	for (const r of report.sort((a, b) => b.bytes - a.bytes)) console.log([r.name, r.src, r.theme, r.family, r.contours, r.bytes, r.flags.join(' ') + (r.note ? ' ｜' + r.note : '')].join('\t'))
	if (bad) {
		console.error('\n失败 ' + bad + ' 枚')
		process.exit(1)
	}
}

if (process.argv[1] && path.resolve(process.argv[1]).endsWith('icon-normalize.mjs')) {
	main()
}
