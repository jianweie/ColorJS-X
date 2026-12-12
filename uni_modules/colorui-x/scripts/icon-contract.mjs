// 单独成文件的原因：名字与码点的权威顺序落在 theme/icon.css 的 296 条选择器上，
// 归一化、构建、闸、目检四家都读这一份，换图标来源时只有它不该动。
import { existsSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const HERE = path.dirname(fileURLToPath(import.meta.url))

export const MODULE_ROOT = path.join(HERE, '..')
export const ICONS_DIR = path.join(MODULE_ROOT, 'icons')
export const ICON_CSS = path.join(MODULE_ROOT, 'theme', 'icon.css')
export const FONT_TTF = path.join(MODULE_ROOT, 'static', 'fonts', 'cu-icon.ttf')
export const CODEPOINTS_UTS = path.join(MODULE_ROOT, 'utils', 'icon-codepoints.uts')
export const RETIRED_TSV = path.join(ICONS_DIR, 'retired.tsv')
export const SELECT_TSV = path.join(HERE, 'icon-select.tsv')

export const GRID = 1024
export const PAD = 64
export const BOX = GRID - PAD * 2
export const CENTER = GRID / 2

// 码点段：PUA 起点 + 按 canonicalNames() 下标递增。上界取 BMP 私有区尾（6,400 槽）——
// 只占 296 槽时写死到 E127 会让「加第 297 枚」直接撞闸，扩展面等于没开（2026-11-01 实测踩到后放宽）。
// 已分配的下标只追加不复用；退役图标把行留在原位封存码点。
export const CP_BASE = 0xe000
export const CP_TOP = 0xf8ff

/**
 * D4 冻结基线：对外承诺的那 296 个名字，逐名逐序不许改、不许删、不许插队。
 * 存在独立文件而不是靠 icon.css 自证的原因：manifest 与 uts 都从 icon.css 派生，
 * 只比自一致性就看不出「契约被改」——改名/删名/调换顺序在派生物里完全自洽。
 * 新图标只能追加在这份之后，追加不改本文件。
 */
export const FROZEN_NAMES = readFileSync(path.join(HERE, 'icon-contract-names.txt'), 'utf8')
	.trim().split(/\r?\n/)

/** icon.css 里的 296 条选择器名 = 名字与码点契约的权威顺序 */
export function canonicalNames() {
	const css = readFileSync(ICON_CSS, 'utf8').replace(/^﻿/, '')
	return css.split(/\r?\n/).filter((l) => l.startsWith('.cuIcon-')).map((l) => l.slice(1).split(/[^A-Za-z0-9_-]/)[0])
}

/**
 * 退役名册 `icons/retired.tsv`：机器可读的「这个名字已发布过、码点永久封存」载体。
 * 本文件由人工增行、normalize 只读不写；列 = 名字 / 退役日 / 原因。
 */
export function readRetired(file = RETIRED_TSV) {
	if (!existsSync(file)) return []
	const out = []
	readFileSync(file, 'utf8')
		.replace(/^﻿/, '')
		.split(/\r?\n/)
		.forEach((l, i) => {
			if (l.trim() === '' || l.startsWith('#')) return
			const cols = l.split('\t')
			if (cols.length < 2) throw new Error(`retired.tsv 第 ${i + 1} 行列数不足（名字 + 退役日 + 原因）：${l}`)
			out.push({ name: cols[0].trim(), date: cols[1].trim(), reason: cols.slice(2).join('\t').trim(), line: i + 1 })
		})
	return out
}

/** 新增名的合法形态；存量 296 名一个不改，其中 12 枚带下划线/数字/连字符/大写，走下面这份枚举例外 */
export const NAME_RE = /^cuIcon-[a-z][a-z0-9]*(-[a-z0-9]+)*$/
export const NAME_EXCEPTIONS = new Set([
	'cuIcon-roundleftfill-copy',
	'cuIcon-redpacket_fill',
	'cuIcon-loading1',
	'cuIcon-loading2',
	'cuIcon-back_android',
	'cuIcon-evaluate_fill',
	'cuIcon-group_fill',
	'cuIcon-play_forward_fill',
	'cuIcon-deliver_fill',
	'cuIcon-notice_forbid_fill',
	'cuIcon-qr_code',
	'cuIcon-cuIcon'
])

export function isLegalName(name) {
	return NAME_RE.test(name) || NAME_EXCEPTIONS.has(name)
}

/**
 * 把路径串拆成子路径并算有向面积（屏幕 y 向下 ⇒ 面积为正即顺时针）。
 * 只认本管线会产出的 M / L / C / Z；三次曲线按 16 段采样。
 */
export function subpathAreas(d) {
	const out = []
	const toks = d.match(/[MLCZ][^MLCZ]*/g) || []
	let pts = []
	let cur = [0, 0]
	const area = (ps) => {
		let s = 0
		for (let i = 0; i < ps.length; i++) {
			const a = ps[i]
			const b = ps[(i + 1) % ps.length]
			s += a[0] * b[1] - b[0] * a[1]
		}
		return s / 2
	}
	const num = (t) => t.trim().split(/[\s,]+/).filter((x) => x.length > 0).map(Number)
	for (const t of toks) {
		const cmd = t[0]
		const args = num(t.slice(1))
		if (cmd === 'M') {
			if (pts.length > 2) out.push(area(pts))
			pts = []
			cur = [args[0], args[1]]
			pts.push(cur)
		} else if (cmd === 'L') {
			cur = [args[0], args[1]]
			pts.push(cur)
		} else if (cmd === 'C') {
			const p0 = cur
			const c1 = [args[0], args[1]]
			const c2 = [args[2], args[3]]
			const p3 = [args[4], args[5]]
			for (let i = 1; i <= 16; i++) {
				const u = i / 16
				const v = 1 - u
				pts.push([
					v * v * v * p0[0] + 3 * v * v * u * c1[0] + 3 * v * u * u * c2[0] + u * u * u * p3[0],
					v * v * v * p0[1] + 3 * v * v * u * c1[1] + 3 * v * u * u * c2[1] + u * u * u * p3[1]
				])
			}
			cur = p3
		} else if (cmd === 'Z') {
			if (pts.length > 2) out.push(area(pts))
			pts = []
		}
	}
	if (pts.length > 2) out.push(area(pts))
	return out
}
