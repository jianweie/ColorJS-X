// 用法（仓库根执行）：node colorui-x/uni_modules/colorui-x/scripts/icon-gate.mjs [--full]
// 也可 import：tests/icon-build.test.mjs 只取 svgProblems() 单测拒绝分支，故把 CLI 收在文件尾的判断里。
// 五数口径拆成两组是有意为之：契约面 = icon.css 选择器 = manifest 行 = icon-codepoints.uts 条目（只许 ≥ 冻结基线 296，加图标就涨，减就红）；
// 出图面 = icons/*.svg = manifest 的 active 行 = TTF cmap 表项。补图过程中两组数不等属正常，两组各自内部必须相等。
// --full 追加一条：出图面必须覆盖冻结基线全部 296 枚 —— todo 行清零后才配得上对外声明「图标已落地」。
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import path, { resolve } from 'node:path'
import {
	BOX, CP_BASE, CP_TOP, CODEPOINTS_UTS, FONT_TTF, FROZEN_NAMES, GRID, ICONS_DIR, ICON_CSS, MODULE_ROOT, SELECT_TSV, canonicalNames, isLegalName, readRetired, subpathAreas
} from './icon-contract.mjs'
import { readRows } from './icon-build.mjs'
import { readTtf } from './icon-ttf.mjs'
import { codepointsUtsBody, cssBlock, fontBase64 } from './icon-emit.mjs'

export const D_MAX = 8192 // 单枚 d 串字节上限：现量最大 4,720 B（cuIcon-brand），留一倍余量
export const CONTOURS_MAX = 24 // 单枚轮廓数上限：现量最大 22（cuIcon-colorlens 的节点）
export const TTF_MAX = 80 * 1024

/** d 串的坐标包络（路径全为绝对坐标命令，两两成对即顶点） */
export function boundsOf(d) {
	const nums = [...d.matchAll(/-?\d+(?:\.\d+)?/g)].map((m) => Number(m[0]))
	if (nums.length < 2) return null
	let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity
	for (let i = 0; i + 1 < nums.length; i += 2) {
		const x = nums[i], y = nums[i + 1]
		if (x < x0) x0 = x
		if (y < y0) y0 = y
		if (x > x1) x1 = x
		if (y > y1) y1 = y
	}
	return { x0, y0, x1, y1 }
}

/** 单枚 SVG 的规范问题清单（返回空数组即合格）：字体编译器不认 stroke，运行时会丢弃 g/transform/引用裁剪 */
export function svgProblems(text) {
	const out = []
	if (text.indexOf(`viewBox="0 0 ${GRID} ${GRID}"`) < 0) out.push(`viewBox 不是 0 0 ${GRID} ${GRID}`)
	const ds = [...text.matchAll(/ d="([^"]*)"/g)].map((m) => m[1])
	if (ds.length !== 1) out.push(`应有且只有一个 <path>，现量 ${ds.length}`)
	const d = ds.join('')
	if (/<(g|image|filter|text|mask|clipPath|use|defs)[\s>/]/.test(text)) out.push('含禁用元素（g/image/filter/text/mask/clipPath/use/defs）')
	if (/transform=|url\(#|linearGradient|radialGradient|stroke=|fill=/.test(text)) out.push('含禁用属性（transform / 引用裁剪 / 渐变 / stroke / 颜色值）')
	if (d.length > D_MAX) out.push(`d 串 ${d.length} B > 上限 ${D_MAX} B`)
	const areas = subpathAreas(d)
	if (areas.length > CONTOURS_MAX) out.push(`轮廓 ${areas.length} 块 > 上限 ${CONTOURS_MAX}`)
	if (areas.some((a) => a === 0)) out.push('含零面积子路径')
	const bb = boundsOf(d)
	if (bb && (bb.x0 < -1 || bb.y0 < -1 || bb.x1 > GRID + 1 || bb.y1 > GRID + 1)) {
		out.push(`越出画布：x ${Math.round(bb.x0)}..${Math.round(bb.x1)} y ${Math.round(bb.y0)}..${Math.round(bb.y1)}`)
	}
	return out
}

/** 仓内字体二进制清单：跳过构建产物与第三方缓存 */
export function walkFonts(dir, out = []) {
	for (const e of readdirSync(dir, { withFileTypes: true })) {
		if (e.name === 'unpackage' || e.name === 'node_modules' || e.name === 'icons-vendor') continue
		const p = path.join(dir, e.name)
		if (e.isDirectory()) walkFonts(p, out)
		else if (/\.(ttf|woff2?|eot|otf)$/i.test(e.name)) out.push(p)
	}
	return out
}

/** 跑一遍全量断言，返回问题清单（空数组 = PASS）与一行读报 */
export function runGate(opts = {}) {
	const full = opts.full === true
	const fails = []
	const fail = (m) => fails.push(m)

	const contract = canonicalNames()
	// D4 只守「对外承诺过的那批一个不许动」，不守「总数必须 296」：卡死总数等于把扩展门关上（2026-11-01 实测加第 297 枚即 FAIL）。
	if (contract.length < FROZEN_NAMES.length) fail(`icon.css 契约名比冻结基线少：现量 ${contract.length} < 基线 ${FROZEN_NAMES.length}（改名或删行即破对外契约）`)
	FROZEN_NAMES.forEach((n, i) => { if (contract[i] !== n) fail(`契约第 ${i + 1} 条被改动：冻结基线是 ${n}，现量 ${contract[i] ?? '（缺）'}（既有名字不许改、不许删、不许插队）`) })

	// ---------- 1. manifest：行集、码点、状态、名字 ----------
	const rows = readRows(path.join(ICONS_DIR, 'manifest.tsv'))
	if (rows.length !== contract.length) fail(`manifest ${rows.length} 行 ≠ icon.css ${contract.length} 条契约（必须逐名同序各占一行）`)
	const seenCp = new Map()
	rows.forEach((r, i) => {
		if (r.name !== contract[i]) fail(`manifest 第 ${r.line} 行名序不符：${r.name} ≠ 契约序第 ${i + 1} 条 ${contract[i]}（码点按下标分配，行序不能动）`)
		if (!isLegalName(r.name)) fail(`图标名非法：${r.name}`)
		if (r.codepoint !== CP_BASE + i) fail(`${r.name} 码点 ${r.codepoint.toString(16).toUpperCase()} ≠ ${CP_BASE.toString(16).toUpperCase()} + 下标 ${i}`)
		if (r.codepoint < CP_BASE || r.codepoint > CP_TOP) fail(`${r.name} 码点越出 U+${CP_BASE.toString(16)}–U+${CP_TOP.toString(16)}：${r.codepoint}`)
		if (seenCp.has(r.codepoint)) fail(`码点重复：${r.name} 与 ${seenCp.get(r.codepoint)} 同为 U+${r.codepoint.toString(16).toUpperCase()}`)
		else seenCp.set(r.codepoint, r.name)
		if (['active', 'todo', 'retired'].includes(r.status) === false) fail(`${r.name} 状态非法：${r.status}`)
		if (r.status === 'active' && r.note.startsWith('iconpark:') === false) fail(`${r.name} 是 active 但 note 没写来源`)
	})

	// ---------- 1-a 退役名册（icons/retired.tsv）：发布过的名字永久封存，码点不许回收 ----------
	const retiredRows = readRetired()
	const retiredNames = new Set()
	const selNames = new Set(
		readFileSync(SELECT_TSV, 'utf8')
			.replace(/^﻿/, '')
			.split(/\r?\n/)
			.filter((l) => l.trim() !== '' && l.startsWith('#') === false)
			.map((l) => l.split('\t')[0].trim())
	)
	for (const r of retiredRows) {
		if (retiredNames.has(r.name)) fail(`退役名册第 ${r.line} 行重复：${r.name}`)
		retiredNames.add(r.name)
		if (!isLegalName(r.name)) fail(`退役名册里的名字非法：${r.name}`)
		if (/^\d{4}-\d{2}-\d{2}$/.test(r.date) === false) fail(`${r.name} 的退役日不是 YYYY-MM-DD：「${r.date}」`)
		if (r.reason === '') fail(`${r.name} 没写退役原因（名册是给后来人看的）`)
		if (contract.indexOf(r.name) < 0) fail(`${r.name} 在退役名册里却不在 icon.css 契约内 —— 退役要求选择器行留着封存码点`)
		if (selNames.has(r.name)) fail(`${r.name} 已退役却又回到选择表 scripts/icon-select.tsv —— 码点不许回收给别的图形`)
		const row = rows.find((x) => x.name === r.name)
		if (row && row.status !== 'retired') fail(`${r.name} 在册但 manifest 行态是 ${row.status}（重跑 npm run icon:normalize，勿手改派生物）`)
		if (existsSync(path.join(ICONS_DIR, r.name + '.svg'))) fail(`${r.name} 已退役但 icons/${r.name}.svg 还在（退役要连图一起摘）`)
	}

	const active = rows.filter((r) => r.status === 'active')
	const svgFiles = existsSync(ICONS_DIR) ? readdirSync(ICONS_DIR).filter((f) => f.endsWith('.svg')).sort() : []
	if (svgFiles.length !== active.length) fail(`icons/*.svg ${svgFiles.length} 枚 ≠ manifest active ${active.length} 行`)
	const statusOf = new Map(rows.map((r) => [r.name, r.status]))
	for (const f of svgFiles) {
		const name = f.replace(/\.svg$/, '')
		if (!statusOf.has(name)) fail(`SVG 不在契约名内：${f}`)
		else if (statusOf.get(name) !== 'active') fail(`SVG 对应的行不是 active：${f}（status=${statusOf.get(name)}）`)
		for (const m of svgProblems(readFileSync(path.join(ICONS_DIR, f), 'utf8'))) fail(`${f} ${m}`)
	}

	// 只剩一个堆栈（2026-11-01 负例实测到）。这里已经红了，不必再让它崩着红。
	const nameOrderOk = rows.every((r, i) => r.name === contract[i])
	const cssText = readFileSync(ICON_CSS, 'utf8')
	if (nameOrderOk) {
		const ttfB64 = fontBase64()
		if (cssText.includes(cssBlock(ttfB64)) === false) fail('icon.css 的字体块与重算结果不一致（请重跑 npm run icon:build，勿手改派生物）')
		if (!existsSync(CODEPOINTS_UTS)) fail('utils/icon-codepoints.uts 不存在（先跑 npm run icon:build）')
		else if (readFileSync(CODEPOINTS_UTS, 'utf8') !== codepointsUtsBody(rows)) fail('icon-codepoints.uts 与重算结果不一致（请重跑 npm run icon:build，勿手改派生物）')
	}

	// ---------- 4. 字体：cmap 与 active 行逐位相等 ----------
	let info = ''
	if (!existsSync(FONT_TTF)) fail('static/fonts/cu-icon.ttf 不存在（先跑 npm run icon:build）')
	else {
		const parsed = readTtf(FONT_TTF)
		const want = active.map((r) => r.codepoint).sort((a, b) => a - b)
		const got = parsed.cmap.slice().sort((a, b) => a - b)
		const miss = want.filter((c) => got.indexOf(c) < 0)
		const extra = got.filter((c) => want.indexOf(c) < 0)
		if (miss.length) fail('TTF 缺码点：' + miss.map((c) => 'U+' + c.toString(16).toUpperCase()).join(', '))
		if (extra.length) fail('TTF 多出码点：' + extra.map((c) => 'U+' + c.toString(16).toUpperCase()).join(', '))
		if (parsed.unitsPerEm !== GRID) fail(`TTF unitsPerEm=${parsed.unitsPerEm} ≠ ${GRID}`)
		const bytes = statSync(FONT_TTF).size
		if (bytes > TTF_MAX) fail(`TTF ${bytes} B > 预算 ${TTF_MAX} B`)
		info = `出图 ${active.length}/${contract.length} 枚｜TTF ${bytes.toLocaleString('en-US')} B｜cmap ${got.length} 项｜可视框 ${BOX}×${BOX}`
		if (full) {
			const covered = new Set(active.map((r) => r.name))
			const missing = FROZEN_NAMES.filter((n) => retiredNames.has(n) === false && covered.has(n) === false)
			if (missing.length) fail(`--full：冻结基线里仍有 ${missing.length} 枚未出图（在册退役项除外）：${missing.slice(0, 8).join(', ')}${missing.length > 8 ? ' …' : ''}`)
		}
	}

	// ---------- 5. 交付边界：无外链、两条 src 各就各位、字体落点唯一 ----------
	// 两条 src 不是冗余：小程序真机的 wxss 只认 https 与 base64（包内路径不通，开发者工具比真机宽容），
	// 而本库约束不发网络请求 ⇒ 小程序只能 base64；App / H5 走模块内路径，省掉 113 KB 重复。
	const srcs = [...cssText.matchAll(/\tsrc: url\('([^']*)'\)/g)].map((m) => m[1])
	if (srcs.length !== 2) fail(`icon.css 的 @font-face 应有「小程序 base64 + 本地路径」两条 src，现 ${srcs.length} 条`)
	for (const s of srcs) if (/^(https?:)?\/\//.test(s)) fail(`@font-face 的 src 是外链（库本体不发网络请求）：${s.slice(0, 80)}`)
	const local = srcs.find((s) => s.startsWith('/'))
	if (!local) fail('缺本地路径那条 src（App / H5 侧的模块内落点）')
	else if (local.startsWith('/uni_modules/colorui-x/static/') === false) fail(`@font-face 的 src 不在模块内 static 落点（随包分发的前提）：${local}`)
	else if (!existsSync(path.join(MODULE_ROOT, local.replace('/uni_modules/colorui-x/', '')))) fail(`@font-face 指向的文件不在盘上：${local}`)
	const B64_HEAD = 'data:font/ttf;base64,'
	const b64 = srcs.find((s) => s.startsWith(B64_HEAD))
	if (!b64) fail('缺 base64 那条 src（小程序真机不认包内路径，删这条等于小程序无图标）')
	else if (existsSync(FONT_TTF) && Buffer.from(b64.slice(B64_HEAD.length), 'base64').length !== statSync(FONT_TTF).size) {
		fail('icon.css 里的 base64 与盘上 cu-icon.ttf 字节数不一致（请重跑 npm run icon:build，勿手改派生物）')
	}
	for (const f of walkFonts(MODULE_ROOT)) {
		const rel = path.relative(MODULE_ROOT, f).split(path.sep).join('/')
		if (rel !== 'static/fonts/cu-icon.ttf') fail(`字体二进制只能落在 static/fonts/cu-icon.ttf，现发现 ${rel}`)
	}

	return { fails, info, todo: rows.filter((r) => r.status === 'todo').length }
}

if (process.argv[1] && resolve(process.argv[1]).endsWith('icon-gate.mjs')) {
	const r = runGate({ full: process.argv.includes('--full') })
	console.log(r.fails.length ? 'ICON GATE FAIL' : 'ICON GATE PASS')
	for (const m of r.fails) console.log('  FAIL ' + m)
	if (r.info) console.log('  ' + r.info)
	if (r.todo) console.log(`  todo ${r.todo} 行未出图`)
	process.exit(r.fails.length ? 1 : 0)
}
