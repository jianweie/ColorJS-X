// 几何引擎回归（icon-geom.mjs 的偏移/绕向/并集语义）：改过几何层就跑一遍，18 项全 PASS 才算没退化。
import { band, offsetClosed, parsePath, ribbon, reverseShape, shapeArea, shapeCircle, shapeToD, ribbon as rb, unionShapes } from './icon-geom.mjs'

const near = (a, b, tol) => Math.abs(a - b) <= tol
let fails = 0
const t = (name, ok, got) => {
	if (!ok) fails++
	console.log((ok ? 'PASS ' : 'FAIL ') + name + ' → ' + got)
}

// 1) 闭合圆外扩：r=100 外扩 20 ⇒ 面积 π·120²
const c = shapeCircle(200, 200, 100)
t('circle 原面积', near(Math.abs(shapeArea(c)), Math.PI * 10000, 100), Math.abs(shapeArea(c)).toFixed(1))
const ex = offsetClosed(c, 20)
t('外扩 20 后面积', near(Math.abs(shapeArea(ex)), Math.PI * 14400, 150), Math.abs(shapeArea(ex)).toFixed(1))
const sh = offsetClosed(c, -20)
t('内缩 20 后面积', near(Math.abs(shapeArea(sh)), Math.PI * 6400, 150), Math.abs(shapeArea(sh)).toFixed(1))
t('外扩结果顺时针', shapeArea(ex) > 0, shapeArea(ex).toFixed(1))

// 2) 环形两轮廓：外顺内逆，nonzero 相减；band 用 h = w/2 = 10 ⇒ π(110²−90²)
const bd = band(c, 20)
t('band 轮廓数', bd.length === 2, bd.length)
t('band 外顺内逆', shapeArea(bd[0]) > 0 && shapeArea(bd[1]) < 0, shapeArea(bd[0]).toFixed(0) + ' / ' + shapeArea(bd[1]).toFixed(0))
t('band 净面积 ≈ 环面积', near(Math.abs(shapeArea(bd[0])) - Math.abs(shapeArea(bd[1])), Math.PI * 4000, 80), (Math.abs(shapeArea(bd[0])) - Math.abs(shapeArea(bd[1]))).toFixed(1))

// 3) 直线圆头粗描边：单一闭合轮廓，面积 = 矩形 + 整圆
const line = parsePath('M100 200L300 200')[0]
const rib = ribbon(line, 20, 'round')
const areas = []
{
	const d = shapeToD(rib)
	const subs = parsePath(d)
	subs.forEach((s) => areas.push(shapeArea(s)))
}
t('ribbon 单一轮廓', areas.length === 1, areas.length)
t('ribbon 面积 ≈ 200×20+π·10²', near(areas[0], 4000 + Math.PI * 100, 120), areas[0].toFixed(1))
t('ribbon 顺时针', areas[0] > 0, areas[0].toFixed(1))

// 4) 挖孔用逆时针单一轮廓
const hole = rb(line, 20, 'round', false)
t('hole 逆时针', shapeArea(hole) < 0, shapeArea(hole).toFixed(1))

// 5) 接缝连续性：ribbon / band 的每段 p1 必须等于下一段 p0
const chain = (s, label) => {
	let bad = 0
	for (let i = 0; i < s.segs.length; i++) {
		const a = s.segs[i].p1
		const b = s.segs[(i + 1) % s.segs.length]
		const q = s.closed ? b.p0 : b.p0
		if (Math.abs(a.x - q.x) > 1e-6 || Math.abs(a.y - q.y) > 1e-6) bad++
		if (!s.closed && i === s.segs.length - 1) break
	}
	t(label + ' 链连续', bad === 0, bad + ' 处断链')
}
chain(rib, 'ribbon')
chain(bd[0], 'band 外')
chain(bd[1], 'band 内')

// 6) 折线拐角（L 形）：单一轮廓，面积 = 两臂矩形 − 角部重叠 + 两个半圆帽 + 斜接三角
const elbow = parsePath('M100 100L300 100L300 300')[0]
const er = ribbon(elbow, 20, 'round')
t('L 形 ribbon 单一轮廓', parsePath(shapeToD(er)).length === 1, parsePath(shapeToD(er)).length)
t('L 形 ribbon 面积合理', shapeArea(er) > 7800 && shapeArea(er) < 8700, shapeArea(er).toFixed(0))

// 7) 反转保持闭合与面积反号
const rv = reverseShape(c)
t('reverse 面积反号', Math.sign(shapeArea(rv)) === -Math.sign(shapeArea(c)), shapeArea(rv).toFixed(0))
t('reverse 链仍闭合', shapeToD(rv).startsWith('M') && shapeToD(rv).endsWith('Z'), shapeToD(rv).slice(0, 12) + '…')

// 8) 48 网格解析：IconPark 的 add 图标两条白线各自开放
const plus = parsePath('M24 16V32')
t('V 命令解析', plus.length === 1 && plus[0].segs.length === 1 && plus[0].closed === false, JSON.stringify(plus[0].segs[0].p1))

// 9) 网格并集：两块重叠正方形 ⇒ 1 块、面积 = 2 格 − 重叠；空返回 = 静默丢孔（曾把 5 枚图标糊成黑块）
const sq = (x0, y0, x1, y1) => ({ closed: true, segs: [[x0, y0], [x1, y0], [x1, y1], [x0, y1]].map((p, i, a) => {
	const q = a[(i + 1) % a.length]
	return { p0: { x: p[0], y: p[1] }, c1: { x: p[0], y: p[1] }, c2: { x: q[0], y: q[1] }, p1: { x: q[0], y: q[1] } }
}) })
const un = unionShapes([sq(100, 100, 300, 260), sq(200, 160, 400, 320)], 4, 4)
t('并集出块', un.length === 1, un.length)
t('并集面积', un.length === 1 && Math.abs(Math.abs(shapeArea(un[0])) - 54000) < 900, un.length ? shapeArea(un[0]).toFixed(0) : '-')

console.log(fails === 0 ? '\nALL PASS' : '\nFAILS=' + fails)
process.exit(fails === 0 ? 0 : 1)
