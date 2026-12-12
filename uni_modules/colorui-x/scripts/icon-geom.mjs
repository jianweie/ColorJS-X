// 源：icons-vendor/iconpark/icons.json 的 svg 字段 —— 48 网格、描边式、只用 M/C/L/H/V/Z（实测 2658 枚、10438 条 path）。
// 模型：shape = { segs: [{p0,c1,c2,p1}], closed }，直线段即 c1==p0、c2==p1 的退化三次。
// 偏移：节点与其控制柄沿「该节点法向 × 斜接系数 × h」整体平移 —— 柄向量不变 ⇒ 保三次曲线、接缝 C0 连续。
// 绕向约定：y 轴向下 ⇒ 有向面积为正即屏幕顺时针。CW 环的 +法向侧朝内，故外扩取 -h。
import { GRID, BOX } from './icon-contract.mjs'

export const SRC_GRID = 48
// IconPark 的笔画（宽 4）常态贴着 viewBox 边缘，48 整格才算内容框；按 40 内接会把墨推出 1024 画布
export const SRC_INK = SRC_GRID
export const SRC_SCALE = BOX / SRC_INK // 896 / 48 ≈ 18.667
export const SRC_MID = SRC_GRID / 2
export const SRC_STROKE = 4

// ---------- 点 ----------
const P = (x, y) => ({ x, y })
const add = (a, b) => P(a.x + b.x, a.y + b.y)
const sub = (a, b) => P(a.x - b.x, a.y - b.y)
const mul = (a, k) => P(a.x * k, a.y * k)
const dot = (a, b) => a.x * b.x + a.y * b.y
const len = (a) => Math.hypot(a.x, a.y)
const unit = (a) => (len(a) < 1e-9 ? null : mul(a, 1 / len(a)))
// x 向右、y 向下 ⇒ nrm 指向行进方向的右手侧
const nrm = (a) => P(-a.y, a.x)

const n = (v) => {
	const r = Math.round(v * 10) / 10
	return Object.is(r, -0) ? '0' : String(r)
}

// ---------- 仿射 ----------
const ID = [1, 0, 0, 1, 0, 0]

/** 矩阵乘 a∘b：对点先施 b 再施 a（与 SVG transform 串联的乘法次序一致） */
function mm(a, b) {
	return [
		a[0] * b[0] + a[2] * b[1],
		a[1] * b[0] + a[3] * b[1],
		a[0] * b[2] + a[2] * b[3],
		a[1] * b[2] + a[3] * b[3],
		a[0] * b[4] + a[2] * b[5] + a[4],
		a[1] * b[4] + a[3] * b[5] + a[5]
	]
}

export function parseTransform(str) {
	let m = ID.slice()
	if (!str) return m
	const RE = /(matrix|translate|scale|rotate|skewX|skewY)\s*\(([^)]*)\)/g
	let t
	while ((t = RE.exec(str))) {
		const a = t[2].split(/[\s,]+/).filter((x) => x.length).map(Number)
		let x = ID.slice()
		if (t[1] === 'matrix') x = a.slice(0, 6)
		else if (t[1] === 'translate') x = [1, 0, 0, 1, a[0] || 0, a[1] || 0]
		else if (t[1] === 'scale') x = [a[0], 0, 0, a[1] == null ? a[0] : a[1], 0, 0]
		else if (t[1] === 'rotate') {
			const r = ((a[0] || 0) * Math.PI) / 180
			const c = Math.cos(r)
			const s = Math.sin(r)
			const cx = a[1] || 0
			const cy = a[2] || 0
			x = [c, s, -s, c, cx - c * cx + s * cy, cy - s * cx - c * cy]
		} else if (t[1] === 'skewX') x = [1, 0, Math.tan(((a[0] || 0) * Math.PI) / 180), 1, 0, 0]
		else throw new Error('暂不支持的 transform：' + t[1])
		m = mm(m, x)
	}
	return m
}

const apply = (m, p) => P(m[0] * p.x + m[2] * p.y + m[4], m[1] * p.x + m[3] * p.y + m[5])

export function applyMatrix(shape, m) {
	return { closed: shape.closed, segs: shape.segs.map((g) => ({ p0: apply(m, g.p0), c1: apply(m, g.c1), c2: apply(m, g.c2), p1: apply(m, g.p1) })) }
}

/** 源 48 网格 → 目标 1024 画布：内容区 BOX、四周 PAD 衬、中心对齐 */
export function toCanvas() {
	const t = GRID / 2 - SRC_MID * SRC_SCALE
	return [SRC_SCALE, 0, 0, SRC_SCALE, t, t]
}

// ---------- 解析 ----------
const NUM = /[-+]?(?:\d*\.\d+|\d+)(?:[eE][-+]?\d+)?/g
const TOK = /([MmLlHhVvCcSsQqTtAaZz])([^MmLlHhVvCcSsQqTtAaZz]*)/g

/**
 * d 串 → 子路径数组。只认 M/L/H/V/C/Z（含小写相对式）；
 */
export function parsePath(d, m) {
	const shapes = []
	let cur = P(0, 0)
	let start = P(0, 0)
	let shape = null
	const flush = () => {
		if (shape && shape.segs.length) shapes.push(shape)
		shape = null
	}
	const begin = (p) => {
		flush()
		shape = { segs: [], closed: false }
		cur = p
		start = p
	}
	// 零长度段丢弃：源里有 `M17 22V22` 这类退化指令，留下会让 joints 拿到空切向量，偏移时崩
	const lineTo = (p) => {
		if (!shape) begin(cur)
		if (len(sub(p, cur)) > 1e-9) shape.segs.push({ p0: cur, c1: cur, c2: p, p1: p })
		cur = p
	}
	let t
	while ((t = TOK.exec(d))) {
		const c = t[1]
		const a = (t[2].match(NUM) || []).map(Number)
		if ('sSqQtTAa'.includes(c)) throw new Error('未实现的 path 命令：' + c)
		if (c === 'M' || c === 'm') {
			for (let i = 0; i + 1 < a.length; i += 2) {
				const p = c === 'M' ? P(a[i], a[i + 1]) : add(cur, P(a[i], a[i + 1]))
				if (i === 0) begin(p)
				else lineTo(p) // M 后余下的坐标按隐式 L 处理
			}
		} else if (c === 'L' || c === 'l') {
			for (let i = 0; i + 1 < a.length; i += 2) lineTo(c === 'L' ? P(a[i], a[i + 1]) : add(cur, P(a[i], a[i + 1])))
		} else if (c === 'H' || c === 'h') {
			for (const x of a) lineTo(c === 'H' ? P(x, cur.y) : P(cur.x + x, cur.y))
		} else if (c === 'V' || c === 'v') {
			for (const y of a) lineTo(c === 'V' ? P(cur.x, y) : P(cur.x, cur.y + y))
		} else if (c === 'C' || c === 'c') {
			for (let i = 0; i + 5 < a.length; i += 6) {
				const rel = c === 'c'
				const c1 = rel ? add(cur, P(a[i], a[i + 1])) : P(a[i], a[i + 1])
				const c2 = rel ? add(cur, P(a[i + 2], a[i + 3])) : P(a[i + 2], a[i + 3])
				const p1 = rel ? add(cur, P(a[i + 4], a[i + 5])) : P(a[i + 4], a[i + 5])
				if (!shape) begin(cur)
				shape.segs.push({ p0: cur, c1, c2, p1 })
				cur = p1
			}
		} else if (c === 'Z' || c === 'z') {
			if (shape && shape.segs.length) {
				if (len(sub(cur, start)) > 1e-6) shape.segs.push({ p0: cur, c1: cur, c2: start, p1: start })
				shape.closed = true
				cur = start
			}
		}
	}
	flush()
	return m ? shapes.map((s) => applyMatrix(s, m)) : shapes
}

const K = 0.5522847498

export function shapeCircle(cx, cy, r, m) {
	return shapeEllipse(cx, cy, r, r, m)
}

export function shapeEllipse(cx, cy, rx, ry, m) {
	const kx = K * rx
	const ky = K * ry
	const t = P(cx, cy - ry)
	const R = P(cx + rx, cy)
	const B = P(cx, cy + ry)
	const L = P(cx - rx, cy)
	const shape = {
		segs: [
			{ p0: t, c1: P(cx + kx, cy - ry), c2: P(cx + rx, cy - ky), p1: R },
			{ p0: R, c1: P(cx + rx, cy + ky), c2: P(cx + kx, cy + ry), p1: B },
			{ p0: B, c1: P(cx - kx, cy + ry), c2: P(cx - rx, cy + ky), p1: L },
			{ p0: L, c1: P(cx - rx, cy - ky), c2: P(cx - kx, cy - ry), p1: t }
		],
		closed: true
	}
	return m ? applyMatrix(shape, m) : shape
}

/** 圆角矩形（顺时针）；rx 超过半边长按 SVG 规约收敛 */
export function shapeRect(x, y, w, h, r, m) {
	const rr = Math.max(0, Math.min(r || 0, w / 2, h / 2))
	const segs = []
	const line = (a, b) => segs.push({ p0: a, c1: a, c2: b, p1: b })
	if (rr <= 0.01) {
		const pts = [P(x, y), P(x + w, y), P(x + w, y + h), P(x, y + h)]
		for (let i = 0; i < 4; i++) line(pts[i], pts[(i + 1) % 4])
	} else {
		const k = K * rr
		const arc = (a, b, c1, c2) => segs.push({ p0: a, c1, c2, p1: b })
		line(P(x + rr, y), P(x + w - rr, y))
		arc(P(x + w - rr, y), P(x + w, y + rr), P(x + w - rr + k, y), P(x + w, y + rr - k))
		line(P(x + w, y + rr), P(x + w, y + h - rr))
		arc(P(x + w, y + h - rr), P(x + w - rr, y + h), P(x + w, y + h - rr + k), P(x + w - rr + k, y + h))
		line(P(x + w - rr, y + h), P(x + rr, y + h))
		arc(P(x + rr, y + h), P(x, y + h - rr), P(x + rr - k, y + h), P(x, y + h - rr + k))
		line(P(x, y + h - rr), P(x, y + rr))
		arc(P(x, y + rr), P(x + rr, y), P(x, y + rr - k), P(x + rr - k, y))
	}
	const shape = { segs, closed: true }
	return m ? applyMatrix(shape, m) : shape
}

export function shapeLine(x1, y1, x2, y2, m) {
	const a = P(x1, y1)
	const b = P(x2, y2)
	const shape = { segs: [{ p0: a, c1: a, c2: b, p1: b }], closed: false }
	return m ? applyMatrix(shape, m) : shape
}

// ---------- 面积与绕向 ----------
/** 有向面积（y 轴向下 ⇒ 正 = 屏幕顺时针）；三次段按 12 步采样，只用于判绕向 */
export function shapeArea(s) {
	const pts = [s.segs[0].p0]
	for (const g of s.segs) {
		const straight = g.c1.x === g.p0.x && g.c1.y === g.p0.y && g.c2.x === g.p1.x && g.c2.y === g.p1.y
		if (straight) {
			pts.push(g.p1)
			continue
		}
		for (let i = 1; i <= 12; i++) {
			const u = i / 12
			const v = 1 - u
			const a = v * v * v
			const b = 3 * v * v * u
			const c = 3 * v * u * u
			const d = u * u * u
			pts.push(P(a * g.p0.x + b * g.c1.x + c * g.c2.x + d * g.p1.x, a * g.p0.y + b * g.c1.y + c * g.c2.y + d * g.p1.y))
		}
	}
	let sum = 0
	for (let i = 0; i < pts.length; i++) {
		const a = pts[i]
		const b = pts[(i + 1) % pts.length]
		sum += a.x * b.y - b.x * a.y
	}
	return sum / 2
}

export function reverseShape(s) {
	const segs = s.segs
		.map((g) => ({ p0: g.p1, c1: g.c2, c2: g.c1, p1: g.p0 }))
		.reverse()
	return { closed: s.closed, segs }
}

/** 强制绕向：cw=true 屏幕顺时针（墨块），false 逆时针（孔） */
export function withSign(s, cw) {
	return shapeArea(s) > 0 === cw ? s : reverseShape(s)
}

// ---------- 偏移 ----------
function segDirs(g) {
	const chord = unit(sub(g.p1, g.p0))
	return { startDir: unit(sub(g.c1, g.p0)) || chord, endDir: unit(sub(g.p1, g.c2)) || chord }
}

/** 各接缝的单位行进方向：joints[k] = { a 到达, b 离开, p 位置 }，闭环首尾同点同向 */
function joints(s) {
	const N = s.segs.length
	const out = []
	for (let k = 0; k <= N; k++) {
		const prev = k === 0 ? (s.closed ? s.segs[N - 1] : null) : s.segs[k - 1]
		const next = k === N ? (s.closed ? s.segs[0] : null) : s.segs[k]
		out.push({
			a: prev ? segDirs(prev).endDir : null,
			b: next ? segDirs(next).startDir : null,
			p: k === 0 ? s.segs[0].p0 : s.segs[k - 1].p1
		})
	}
	return out
}

const isStraight = (g) => g.c1.x === g.p0.x && g.c1.y === g.p0.y && g.c2.x === g.p1.x && g.c2.y === g.p1.y

/** 用弦长与切向转角反推该段等效圆（IconPark 的曲线绝大多数是圆弧近似）：r、朝圆心的单位向、圆心 */
function arcFit(g) {
	const a = segDirs(g)
	if (!a.startDir || !a.endDir) return null
	const cross = a.startDir.x * a.endDir.y - a.startDir.y * a.endDir.x
	const turn = Math.atan2(cross, dot(a.startDir, a.endDir))
	const chord = len(sub(g.p1, g.p0))
	if (Math.abs(turn) < 1e-3 || chord < 1e-6) return null
	const nb = add(nrm(a.startDir), nrm(a.endDir))
	const l = len(nb)
	if (l < 1e-6) return null
	const r = chord / (2 * Math.sin(Math.abs(turn) / 2))
	const toCenter = mul(mul(nb, 1 / l), Math.sign(turn))
	const center = add(mul(add(g.p0, g.p1), 0.5), mul(toCenter, r * Math.cos(Math.abs(turn) / 2)))
	return { r, center }
}

/**
 * 沿法向整体平移 h（正 = 行进方向右手侧）。
 * 节点：沿「角平分法向 × 斜接系数」平移，斜接限幅 cos≥0.35、倍率≤3，尖角不至于戳出老长。
 * 控制柄：只平移会让圆弧偏移「掐腰」（实测 r=100 外扩 20 面积少 18%），故按该段等效圆的
 * 实际半径增量同比缩放柄长 —— 同心弧偏移因此精确（实测误差 0.3% 内，即采样误差）。
 */
export function offsetShape(s, h) {
	const js = joints(s)
	const off = js.map((j) => {
		if (j.a && j.b) {
			const na = nrm(j.a)
			const nb = nrm(j.b)
			const mg = add(na, nb)
			const ml = len(mg)
			if (ml > 1e-6) {
				const mu = mul(mg, 1 / ml)
				return mul(mu, h * Math.min(1 / Math.max(dot(mu, na), 0.35), 3))
			}
			return mul(na, h)
		}
		return mul(nrm(j.a || j.b), h)
	})
	const pos = js.map((j, i) => add(j.p, off[i]))
	const segs = s.segs.map((g, i) => {
		const a = pos[i]
		const b = pos[i + 1] || pos[0]
		if (isStraight(g)) return { p0: a, c1: a, c2: b, p1: b }
		const fit = arcFit(g)
		let k = 1
		if (fit) {
			const grew = (len(sub(a, fit.center)) + len(sub(b, fit.center))) / 2
			k = Math.min(Math.max(grew / fit.r, 0.2), 5)
		}
		return { p0: a, c1: add(a, mul(sub(g.c1, g.p0), k)), c2: add(b, mul(sub(g.c2, g.p1), k)), p1: b }
	})
	return { closed: s.closed, segs }
}

/** 闭合环沿外法向偏移 |d|（d>0 外扩、d<0 内缩），结果恒为顺时针 */
export function offsetClosed(s, d) {
	const cw = withSign(s, true)
	const r = Math.abs(d)
	// CW 环的 +法向侧朝内 ⇒ 外扩取 -r；若实测方向相反（反常源数据）按实测纠正
	const outward = Math.abs(shapeArea(offsetShape(cw, -r))) >= Math.abs(shapeArea(cw))
	const wantOut = d >= 0
	return withSign(offsetShape(cw, wantOut === outward ? -r : r), true)
}

/** 外扩（描边外沿） */
export const expandClosed = (s, h) => offsetClosed(s, Math.abs(h))

/** 内缩（孔的外沿让位） */
export const shrinkClosed = (s, h) => offsetClosed(s, -Math.abs(h))

// ---------- 圆弧 ----------
function arcSegs(c, r, a0, sweep) {
	const steps = Math.max(1, Math.ceil(Math.abs(sweep) / (Math.PI / 2)))
	const out = []
	for (let i = 0; i < steps; i++) {
		const s = a0 + (sweep * i) / steps
		const e = a0 + (sweep * (i + 1)) / steps
		const k = (4 / 3) * Math.tan((e - s) / 4) * r
		const p0 = P(c.x + r * Math.cos(s), c.y + r * Math.sin(s))
		const p1 = P(c.x + r * Math.cos(e), c.y + r * Math.sin(e))
		const t0 = P(-Math.sin(s), Math.cos(s))
		const t1 = P(-Math.sin(e), Math.cos(e))
		out.push({ p0, c1: add(p0, mul(t0, k)), c2: sub(p1, mul(t1, k)), p1 })
	}
	return out
}

/** 圆头端帽：从外沿点绕到内沿点（两点关于端点中心 diametric），鼓出方向对齐行进方向 */
function capSegs(center, r, from, to, travel) {
	const a0 = Math.atan2(from.y - center.y, from.x - center.x)
	for (const sgn of [1, -1]) {
		const am = a0 + (sgn * Math.PI) / 2
		if (dot(P(Math.cos(am), Math.sin(am)), travel) >= 0) return arcSegs(center, r, a0, sgn * Math.PI)
	}
	return arcSegs(center, r, a0, Math.PI)
}

/**
 * 开口折线/曲线 → 「单一」闭合轮廓（描边加粗成墨块或孔）。
 * 孔必须单一轮廓：多块逆时针轮廓彼此重叠处绕数 −2，落在顺时针实心（+1）里算成 −1 ≠ 0 ⇒ 又被填回来，孔里出现黑渣。
 */
export function ribbon(s, w, cap = 'round', cw = true) {
	const h = w / 2
	const A = offsetShape(s, h)
	const B = reverseShape(offsetShape(s, -h))
	let shape
	if (cap === 'round') {
		const lastSeg = s.segs[s.segs.length - 1]
		const endTravel = segDirs(lastSeg).endDir
		const startTravel = mul(segDirs(s.segs[0]).startDir, -1)
		shape = {
			closed: true,
			segs: A.segs
				.concat(
					capSegs(lastSeg.p1, h, A.segs[A.segs.length - 1].p1, B.segs[0].p0, endTravel),
					B.segs,
					capSegs(s.segs[0].p0, h, B.segs[B.segs.length - 1].p1, A.segs[0].p0, startTravel)
				)
		}
	} else {
		shape = { closed: true, segs: A.segs.concat(B.segs) }
	}
	return withSign(shape, cw)
}

/** 闭合环 → 环形两轮廓（外顺 + 内逆），线稿风格用 */
export function band(s, w) {
	const h = w / 2
	return [expandClosed(s, h), reverseShape(shrinkClosed(s, h))]
}

// ---------- 输出 ----------
export function shapeToD(s) {
	if (!s.segs.length) throw new Error('空轮廓')
	let d = 'M' + n(s.segs[0].p0.x) + ' ' + n(s.segs[0].p0.y)
	for (const g of s.segs) {
		const straight = Math.abs(g.c1.x - g.p0.x) < 1e-6 && Math.abs(g.c1.y - g.p0.y) < 1e-6 && Math.abs(g.c2.x - g.p1.x) < 1e-6 && Math.abs(g.c2.y - g.p1.y) < 1e-6
		if (straight) d += 'L' + n(g.p1.x) + ' ' + n(g.p1.y)
		else d += 'C' + n(g.c1.x) + ' ' + n(g.c1.y) + ' ' + n(g.c2.x) + ' ' + n(g.c2.y) + ' ' + n(g.p1.x) + ' ' + n(g.p1.y)
	}
	if (s.closed) d += 'Z'
	return d
}

export const shapesToD = (list) => list.map(shapeToD).join('')

// ---------- 布尔（仅用于「孔与孔重叠」修复，不参与常规几何） ----------
/** 三次段按 steps 步采样成点列；直线段只留端点 */
export function flatten(s, steps = 12) {
	const pts = [s.segs[0].p0]
	for (const g of s.segs) {
		const straight = Math.abs(g.c1.x - g.p0.x) < 1e-9 && Math.abs(g.c1.y - g.p0.y) < 1e-9 && Math.abs(g.c2.x - g.p1.x) < 1e-9 && Math.abs(g.c2.y - g.p1.y) < 1e-9
		if (straight) {
			pts.push(g.p1)
			continue
		}
		for (let i = 1; i <= steps; i++) {
			const u = i / steps
			const v = 1 - u
			const a = v * v * v
			const b = 3 * v * v * u
			const c = 3 * v * u * u
			const d = u * u * u
			pts.push({ x: a * g.p0.x + b * g.c1.x + c * g.c2.x + d * g.p1.x, y: a * g.p0.y + b * g.c1.y + c * g.c2.y + d * g.p1.y })
		}
	}
	return pts
}

export const insidePoly = (pts, p) => {
	let c = false
	for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
		const a = pts[i]
		const b = pts[j]
		if (a.y > p.y !== b.y > p.y && p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x) c = !c
	}
	return c
}

/** 共线点抽稀 + Douglas–Peucker：把阶梯边界压回少量折点 */
function simplify(pts, tol) {
	const collinear = (src) => {
		const out = []
		for (let i = 0; i < src.length; i++) {
			const a = out[out.length - 1]
			const b = src[i]
			const c = src[(i + 1) % src.length]
			if (!a || !c) {
				out.push(b)
				continue
			}
			const cross = (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x)
			if (Math.abs(cross) > 1e-9) out.push(b)
		}
		return out
	}
	const dp = (src) => {
		if (src.length < 3) return src
		const keep = new Uint8Array(src.length)
		keep[0] = keep[src.length - 1] = 1
		const stack = [[0, src.length - 1]]
		while (stack.length) {
			const [a, b] = stack.pop()
			if (b <= a + 1) continue
			let far = -1
			let max = 0
			for (let i = a + 1; i < b; i++) {
				const d = distToSeg(src[i], src[a], src[b])
				if (d > max) {
					max = d
					far = i
				}
			}
			if (max > tol && far > 0) {
				keep[far] = 1
				stack.push([a, far], [far, b])
			}
		}
		return src.filter((_, i) => keep[i])
	}
	return dp(collinear(pts))
}

function distToSeg(p, a, b) {
	const dx = b.x - a.x
	const dy = b.y - a.y
	const l2 = dx * dx + dy * dy
	if (l2 < 1e-12) return Math.hypot(p.x - a.x, p.y - a.y)
	let t = ((p.x - a.x) * dx + (p.y - a.y) * dy) / l2
	t = Math.max(0, Math.min(1, t))
	return Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy))
}

/** 掩膜 → 闭合轮廓：每格一律按屏幕顺时针出边（外边界成顺时针=墨，掏空的岛成逆时针=孔），
 *  否则首尾接不上环，追出来全是断链 ⇒ 并集恒空 ⇒ 孔整批消失、图标糊成黑块（实测踩过）。 */
function traceMask(mask, cols, rows, x0, y0, step, tol) {
	const segs = []
	const at = (i, j) => (i < 0 || j < 0 || i >= cols || j >= rows ? 0 : mask[j * cols + i])
	for (let j = 0; j < rows; j++) {
		for (let i = 0; i < cols; i++) {
			if (!at(i, j)) continue
			const q = (k, l) => ({ x: x0 + k * step, y: y0 + l * step })
			if (!at(i, j - 1)) segs.push([q(i, j), q(i + 1, j)])
			if (!at(i + 1, j)) segs.push([q(i + 1, j), q(i + 1, j + 1)])
			if (!at(i, j + 1)) segs.push([q(i + 1, j + 1), q(i, j + 1)])
			if (!at(i - 1, j)) segs.push([q(i, j + 1), q(i, j)])
		}
	}
	// 端点串接成闭合环（端点必须是 {x,y}：simplify / polyShape 只认这两个字段，塞数组会全变 NaN）
	const key = (p) => Math.round(p.x * 10) + '|' + Math.round(p.y * 10)
	const bucket = new Map()
	segs.forEach((s, idx) => {
		const k = key(s[0])
		if (!bucket.has(k)) bucket.set(k, [])
		bucket.get(k).push(idx)
	})
	const used = new Uint8Array(segs.length)
	const loops = []
	for (let start = 0; start < segs.length; start++) {
		if (used[start]) continue
		const pts = []
		let cur = start
		let guard = 0
		while (cur !== undefined && !used[cur] && guard++ < segs.length + 4) {
			used[cur] = 1
			pts.push(segs[cur][0])
			const endKey = key(segs[cur][1])
			let next
			for (const cand of bucket.get(endKey) || []) if (!used[cand]) {
				next = cand
				break
			}
			if (next === undefined) break
			cur = next
			if (cur === start) {
				used[start] = 1
				break
			}
		}
		if (pts.length > 3) {
			const sp = simplify(pts.concat(pts[0]), tol)
			if (sp.length > 3) loops.push(polyShape(sp))
		}
	}
	return loops
}

/** 掩膜网格的公共参数：外扩一格，保证边界点都落在格心之内 */
function gridOf(bb, step) {
	let x0 = bb.x0 - step
	let y0 = bb.y0 - step
	const x1 = bb.x1 + step
	const y1 = bb.y1 + step
	const cols = Math.ceil((x1 - x0) / step) + 1
	const rows = Math.ceil((y1 - y0) / step) + 1
	return { x0, y0, cols, rows }
}

/**
 * 多个重叠闭合轮廓 → 并集轮廓（直线段，无曲线）。
 * 只在检测出几何冲突时调用，正常图标不走这条路（否则曲线全被拉直，字号暴涨）。
 */
export function unionShapes(list, step = 2, tol = 2) {
	const polys = list.map((s) => flatten(s, 16))
	const bb = boundsOfPts(polys.flat())
	const { x0, y0, cols, rows } = gridOf(bb, step)
	const mask = new Uint8Array(cols * rows)
	for (let j = 0; j < rows; j++) {
		for (let i = 0; i < cols; i++) {
			const p = { x: x0 + (i + 0.5) * step, y: y0 + (j + 0.5) * step }
			for (const poly of polys) if (insidePoly(poly, p)) {
				mask[j * cols + i] = 1
				break
			}
		}
	}
	return traceMask(mask, cols, rows, x0, y0, step, tol)
}

/**
 * 一组带符号轮廓 → 按 nonzero 净绕数重描成互不冲突的轮廓（净绕数 ≥1 才算墨）。
 * nonzero 表达不了「孔里再画一圈白环」（环心算成 −1+1−1=−1 又刷黑），只能整体重描：
 * 外边界成顺时针、掏空的岛成逆时针，孔叠孔与孔出墨一并消解。代价是曲线被拉成 step 长的折线。
 */
export function booleanMask(contours, step = 2, tol = 2) {
	const polys = contours.map((s) => flatten(s, 16))
	const signs = contours.map((s) => (shapeArea(s) < 0 ? -1 : 1))
	const bb = boundsOfPts(polys.flat())
	const { x0, y0, cols, rows } = gridOf(bb, step)
	const mask = new Uint8Array(cols * rows)
	for (let j = 0; j < rows; j++) {
		for (let i = 0; i < cols; i++) {
			const p = { x: x0 + (i + 0.5) * step, y: y0 + (j + 0.5) * step }
			let w = 0
			for (let k = 0; k < polys.length; k++) if (insidePoly(polys[k], p)) w += signs[k]
			mask[j * cols + i] = w >= 1 ? 1 : 0
		}
	}
	return traceMask(mask, cols, rows, x0, y0, step, tol)
}

function boundsOfPts(pts) {
	let x0 = Infinity
	let y0 = Infinity
	let x1 = -Infinity
	let y1 = -Infinity
	for (const q of pts) {
		x0 = Math.min(x0, q.x)
		y0 = Math.min(y0, q.y)
		x1 = Math.max(x1, q.x)
		y1 = Math.max(y1, q.y)
	}
	return { x0, y0, x1, y1 }
}

/** 点列 → 直线段闭合 shape */
export function polyShape(pts) {
	const segs = []
	for (let i = 0; i < pts.length; i++) {
		const a = pts[i]
		const b = pts[(i + 1) % pts.length]
		segs.push({ p0: P(a.x, a.y), c1: P(a.x, a.y), c2: P(b.x, b.y), p1: P(b.x, b.y) })
	}
	return { closed: true, segs }
}

/** 控制点包围盒（自检与越界报告用） */
export function shapeBBox(s) {
	const pts = [s.segs[0].p0]
	for (const g of s.segs) pts.push(g.c1, g.c2, g.p1)
	const xs = pts.map((p) => p.x)
	const ys = pts.map((p) => p.y)
	return { x0: Math.min(...xs), y0: Math.min(...ys), x1: Math.max(...xs), y1: Math.max(...ys) }
}
