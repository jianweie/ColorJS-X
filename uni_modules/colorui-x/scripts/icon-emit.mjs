// 两份派生物都由 icon-build.mjs 调用，禁止手改；闸（icon-gate.mjs）按同一套规则重算比对，不一致即 FAIL。
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { CODEPOINTS_UTS, CP_BASE, CP_TOP, FONT_TTF, FROZEN_NAMES, ICON_CSS, canonicalNames } from './icon-contract.mjs'

/** 盘上 TTF → base64（小程序分支的 src 正文）。文件不在返回空串，缺字体由闸单独报。 */
export function fontBase64() {
	return existsSync(FONT_TTF) ? readFileSync(FONT_TTF).toString('base64') : ''
}

/** App / H5 侧的字体落点：随 uni_modules 分发，模块内 static 是唯一交付位置（工程根 static 属宿主，不占用） */
export const FONT_URL = '/uni_modules/colorui-x/static/fonts/cu-icon.ttf'

const BEGIN = '/* ==== cu-icon 字体声明：由 scripts/icon-build.mjs 生成，请勿手改 ==== */'
const END = '/* ==== cu-icon 字体声明结束 ==== */'

/** 生成块正文：@font-face 全局注册一次，字族挂在 .cu-icon 基类上（扁平选择器，蒸汽模式可用）。
 *  两条 src 按端分叉，不是「多备一份写法」而是各端只认一种：
 *  - 小程序真机的 wxss 不认包内路径（只接受 https 与 base64 Data URL；开发者工具比真机宽容，模拟器出字不算证据），
 *    且本库约束「不发网络请求」⇒ 小程序只能走 base64；
 *  - App / H5 走模块内本地路径，省掉 113 KB 的 base64 重复。
 *  base64 由 TTF 现算，闸（icon-gate.mjs）按盘上 TTF 重算比对，手改即 FAIL。 */
export function cssBlock(base64 = '', fontUrl = FONT_URL) {
	const face = (src) => ['@font-face {', '\tfont-family: cuIcon;', "\tsrc: url('" + src + "') format('truetype');", '}'].join('\n')
	return [
		BEGIN,
		'/* #ifdef MP */',
		face('data:font/ttf;base64,' + base64),
		'/* #endif */',
		'/* #ifndef MP */',
		face(fontUrl),
		'/* #endif */',
		'.cu-icon {',
		'\tfont-family: cuIcon;',
		'}',
		END
	].join('\n')
}

/**
 * 幂等写 icon.css 的字体块：已有标记则整段替换，没有则插在第一条 `.cuIcon-` 规则之前。
 * 296 条类名骨架一行不动（名字契约 D4）。
 */
export function writeIconCss(base64 = '', fontUrl = FONT_URL) {
	const css = readFileSync(ICON_CSS, 'utf8')
	const block = cssBlock(base64, fontUrl)
	let out
	if (css.includes(BEGIN)) {
		const i = css.indexOf(BEGIN)
		const j = css.indexOf(END) + END.length
		out = css.slice(0, i) + block + css.slice(j)
	} else {
		const first = css.indexOf('.cuIcon-')
		if (first < 0) throw new Error('icon.css 里没有 .cuIcon- 选择器，字体块无处可插')
		const at = css.lastIndexOf('\n', css.lastIndexOf('\n', first - 1)) + 1
		out = css.slice(0, at) + block + '\n' + css.slice(at)
	}
	if (out !== css) writeFileSync(ICON_CSS, out)
	return { changed: out !== css, path: ICON_CSS }
}

/** manifest 行 + 契约序 → icon-codepoints.uts 的完整正文（纯函数，闸做重算比对时直接用它，不落盘）。
 *  不可见字符进了源码既看不出也改不动，故运行时用 String.fromCharCode 现拼。 */
export function codepointsUtsBody(rows, added = '0.1.0') {
	const contract = canonicalNames()
	const byName = new Map(rows.map((r) => [r.name, r]))
	const missing = contract.filter((n) => !byName.has(n))
	if (missing.length) throw new Error('manifest 缺 ' + missing.length + ' 行契约名：' + missing.slice(0, 5).join(', '))
	const nameLits = contract.map((n) => "\t'" + n + "'").join(',\n')
	const codeLits = contract.map((n) => '\t' + byName.get(n).codepoint).join(',\n')
	const familyLits = contract.map((n) => "\t'" + (byName.get(n).family || '未归族') + "'").join(',\n')
	return [
		'// 由 colorui-x/uni_modules/colorui-x/scripts/icon-build.mjs 生成，请勿手改。',
		'// 名字与码点来源：theme/icon.css 的 ' + contract.length + ' 条选择器序（名字与下标）+ icons/manifest.tsv 的码点。',
		'// 规则：码点 = 0x' + CP_BASE.toString(16).toUpperCase() + ' + 下标，只追加不复用；退役图标把行留在原位并封存码点，故三张表的下标必须始终一致。',
		'// 引入版本：' + added,
		'',
		'/** ' + contract.length + ' 个合法图标名（带 cuIcon- 前缀的全名），顺序即码点序；前 ' + FROZEN_NAMES.length + ' 个是对外承诺的冻结基线，只许在其后追加 */',
		'export const cuIconNames: string[] = [',
		nameLits,
		']',
		'',
		'/** 与 cuIconNames 下标对齐的十进制码点（现占 U+' + CP_BASE.toString(16).toUpperCase() + '–U+' + (CP_BASE + contract.length - 1).toString(16).toUpperCase() + '，段顶 U+' + CP_TOP.toString(16).toUpperCase() + '，只追加不复用） */',
		'export const cuIconCodes: number[] = [',
		codeLits,
		']',
		'',
		'/** 与 cuIconNames 下标对齐的族名（manifest 第 3 列，12 族 + 未归族），预览页按族分区用 */',
		'export const cuIconFamilies: string[] = [',
		familyLits,
		']',
		'',
		'/** 名字 → 字形字符；不在清单内返回空串（调用方负责告警） */',
		'export function cuIconGlyph(name: string): string {',
		'\tconst i = cuIconNames.indexOf(name)',
		'\tif (i < 0) {',
		"\t\treturn ''",
		'\t}',
		'\treturn String.fromCharCode(cuIconCodes[i])',
		'}',
		''
	].join('\n')
}

/** 落盘派生物：内容与盘上一致就不写（避免无谓的 mtime 变动打断差量编译） */
export function writeCodepointsUts(rows, added = '0.1.0') {
	const body = codepointsUtsBody(rows, added)
	const before = existsSync(CODEPOINTS_UTS) ? readFileSync(CODEPOINTS_UTS, 'utf8') : ''
	if (body !== before) writeFileSync(CODEPOINTS_UTS, body)
	return { changed: body !== before, path: CODEPOINTS_UTS, entries: (body.match(/^\t'cuIcon-/gm) || []).length }
}
