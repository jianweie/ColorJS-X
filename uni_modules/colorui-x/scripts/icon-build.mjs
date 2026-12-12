import { createReadStream, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { basename, dirname, join, resolve } from 'node:path';
import { once } from 'node:events';
import { SVGIcons2SVGFontStream } from 'svgicons2svgfont';
import svg2ttf from 'svg2ttf';
import { readTtf } from './icon-ttf.mjs';
import { stripPostGlyphNames } from './icon-post.mjs';
import { FONT_TTF, ICONS_DIR } from './icon-contract.mjs';
import { writeCodepointsUts, writeIconCss } from './icon-emit.mjs';

function arg(name, dflt) {
	const i = process.argv.indexOf('--' + name);
	return i > -1 && process.argv[i + 1] ? process.argv[i + 1] : dflt;
}

// manifest.tsv：name<TAB>码点(16进制，无 0x)<TAB>族<TAB>状态<TAB>note<TAB>引入版本
export function readRows(path) {
	if (!existsSync(path)) throw new Error(`manifest 不存在：${path}`);
	const lines = readFileSync(path, 'utf8').replace(/^\uFEFF/, '').split(/\r?\n/);
	const rows = [];
	for (const [i, line] of lines.entries()) {
		if (line.trim() === '' || line.startsWith('#')) continue;
		const cols = line.split('\t');
		if (cols.length < 2) throw new Error(`manifest 第 ${i + 1} 行列数不足：${line}`);
		const [name, cp, family = '', status = 'active', note = '', version = ''] = cols;
		const codepoint = Number.parseInt(cp, 16);
		if (!Number.isFinite(codepoint)) throw new Error(`manifest 第 ${i + 1} 行码点非法：${cp}`);
		rows.push({ name, codepoint, family, status, note, version, line: i + 1 });
	}
	return rows;
}

/** 只取出图的一行（active）：字体编译与目检页都按这个集合走 */
export function readManifest(path) {
	return readRows(path).filter(r => r.status === 'active');
}

export async function buildFont({ iconsDir, manifestPath, outPath }) {
	const rows = readManifest(manifestPath);
	const missing = rows.filter(r => !existsSync(join(iconsDir, r.name + '.svg')));
	if (missing.length) {
		throw new Error('缺 SVG 源：' + missing.map(r => r.name).join(', '));
	}
	const dup = rows.map(r => r.codepoint).filter((c, i, a) => a.indexOf(c) !== i);
	if (dup.length) throw new Error('manifest 码点重复：' + [...new Set(dup)].map(c => c.toString(16)).join(', '));
	const dupName = rows.map(r => r.name).filter((n, i, a) => a.indexOf(n) !== i);
	if (dupName.length) throw new Error('manifest 名字重复：' + [...new Set(dupName)].join(', '));

	const fontStream = new SVGIcons2SVGFontStream({
		fontName: 'cuIcon',
		fontId: 'cuIcon',
		fontHeight: 1024,
		ascent: 1024,
		descent: 0,
		normalize: false,
		centerHorizontally: false,
		centerVertically: false
	});

	let svgFont = '';
	fontStream.on('data', chunk => { svgFont += chunk; });
	const failures = [];
	fontStream.on('error', err => failures.push(String(err && err.message ? err.message : err)));

	for (const row of rows) {
		const stream = createReadStream(join(iconsDir, row.name + '.svg'));
		stream.on('error', err => failures.push(`${row.name}: ${err.message}`));
		stream.metadata = {
			name: row.name,
			unicode: [String.fromCodePoint(row.codepoint)]
		};
		fontStream.write(stream);
	}
	fontStream.end();
	await once(fontStream, 'end');

	if (failures.length) throw new Error('SVG 解析失败：\n  ' + failures.join('\n  '));

	// 时间戳仍由 svg2ttf 现取，stripPostGlyphNames 只动 post 表与校验字段。
	const ttf = svg2ttf(svgFont, {});
	const buf = stripPostGlyphNames(Buffer.from(ttf.buffer));
	mkdirSync(dirname(outPath), { recursive: true });
	writeFileSync(outPath, buf);

	// 回读自证：cmap 必须与 manifest 码点集合完全相等
	const parsed = readTtf(outPath);
	const want = rows.map(r => r.codepoint).sort((a, b) => a - b);
	const got = parsed.cmap;
	const missingCp = want.filter(c => !got.includes(c));
	const extraCp = got.filter(c => !want.includes(c));

	return {
		outPath,
		bytes: buf.length,
		glyphsInFont: parsed.numGlyphs,
		unitsPerEm: parsed.unitsPerEm,
		manifestCount: rows.length,
		cmapCount: got.length,
		missingCodepoints: missingCp.map(c => c.toString(16).toUpperCase()),
		extraCodepoints: extraCp.map(c => c.toString(16).toUpperCase()),
		cmap: got.map(c => c.toString(16).toUpperCase())
	};
}

if (process.argv[1] && resolve(process.argv[1]).endsWith('icon-build.mjs')) {
	const iconsDir = resolve(arg('icons', ICONS_DIR));
	const manifestPath = resolve(arg('manifest', join(ICONS_DIR, 'manifest.tsv')));
	const outPath = resolve(arg('out', FONT_TTF));
	console.log(`构建 ${basename(iconsDir)}/*.svg → ${outPath}`);
	const report = await buildFont({ iconsDir, manifestPath, outPath });
	console.log(JSON.stringify({ ...report, cmap: undefined }, null, 1));
	if (report.missingCodepoints.length || report.extraCodepoints.length || report.cmapCount !== report.manifestCount) {
		console.error('FAIL：cmap 与 manifest 不一致');
		process.exit(1);
	}
	console.log(`OK：${report.manifestCount} 枚 → ${report.outPath}（${report.bytes} B，unitsPerEm=${report.unitsPerEm}）`);

	// 派生物：字体块写进 icon.css，码点表写进 utils/icon-codepoints.uts（--no-emit 只出字体，供闸做重算比对）
	if (!process.argv.includes('--no-emit')) {
		const css = writeIconCss(readFileSync(report.outPath).toString('base64'));
		const uts = writeCodepointsUts(readRows(manifestPath));
		console.log(`派生物：icon.css 字体块${css.changed ? '已重写' : '无变化'}；icon-codepoints.uts ${uts.entries} 条${uts.changed ? '已重写' : '无变化'}`);
	}
}
