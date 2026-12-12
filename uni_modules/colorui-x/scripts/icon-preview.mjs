// 图标目检页（Wave 1 视觉闸）：左格 = icons/*.svg 原样内联，右格 = 打进字体后按码点渲染。
// 两格一致才说明 SVG→TTF 转换没有吃掉绕向。用法（仓库根执行）：
//   node colorui-x/uni_modules/colorui-x/scripts/icon-preview.mjs --out <html 路径>
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { buildFont, readManifest } from './icon-build.mjs'
import { ICONS_DIR, subpathAreas } from './icon-contract.mjs'

function arg(name, dflt) {
	const i = process.argv.indexOf('--' + name)
	return i > -1 && process.argv[i + 1] ? process.argv[i + 1] : dflt
}

const outHtml = resolve(arg('out', join(dirname(process.argv[1]), 'icon-preview.html')))
mkdirSync(dirname(outHtml), { recursive: true })
const ttfPath = outHtml.replace(/\.html$/, '.ttf')

const report = await buildFont({ iconsDir: ICONS_DIR, manifestPath: join(ICONS_DIR, 'manifest.tsv'), outPath: ttfPath })
const b64 = readFileSync(ttfPath).toString('base64')
const rows = readManifest(join(ICONS_DIR, 'manifest.tsv'))

const cell = (row) => {
	const svg = readFileSync(join(ICONS_DIR, row.name + '.svg'), 'utf8')
	const path = svg.match(/ d="([^"]*)"/)[1]
	const areas = subpathAreas(path)
	const cw = areas.filter((a) => a > 0).length
	const ccw = areas.length - cw
	return '<div class="c"><div class="s">' + svg.replace(/^<\?xml[^>]*\?>\s*/, '') + '</div>' +
		'<div class="g">' + String.fromCodePoint(row.codepoint) + '</div>' +
		'<div class="n">' + row.name + '</div><div class="m">U+' + row.codepoint.toString(16).toUpperCase() +
		' · 轮廓 ' + areas.length + '（顺 ' + cw + ' / 逆 ' + ccw + '）</div></div>'
}

const html = '<!doctype html><html lang="zh"><head><meta charset="utf-8"><title>图标目检</title><style>' +
	'@font-face{font-family:cuIcon;src:url(data:font/ttf;base64,' + b64 + ') format("truetype")}' +
	'body{margin:0;background:#fff;color:#111;font:12px/1.4 system-ui,sans-serif}' +
	'h1{font-size:14px;margin:12px}' +
	'.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:10px;padding:12px}' +
	'.c{border:1px solid #ddd;padding:8px;text-align:center}' +
	'.s svg{width:96px;height:96px;display:block;margin:0 auto}' +
	'.g{font-family:cuIcon;font-size:96px;line-height:96px;height:96px}' +
	'.n{word-break:break-all;margin-top:4px}' +
	'.m{color:#888}' +
	'</style></head><body><h1>' + rows.length + ' 枚 · 字体 ' + report.bytes + ' B · glyphs=' + report.glyphsInFont + ' · cmap=' + report.cmapCount + '</h1>' +
	'<div class="grid">' + rows.map(cell).join('') + '</div></body></html>\n'

writeFileSync(outHtml, html)
console.log('目检页：' + outHtml)
console.log('字体：' + ttfPath + '（' + report.bytes + ' B）；cmap 与 manifest ' + (report.cmapCount === report.manifestCount ? '一致' : '不一致'))
