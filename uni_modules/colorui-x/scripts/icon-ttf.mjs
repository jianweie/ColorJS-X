import { readFileSync } from 'node:fs';

function u16(buf, off) { return buf.readUInt16BE(off); }
function u32(buf, off) { return buf.readUInt32BE(off); }

// 读 sfnt 表目录，返回 { tag: { offset, length } }
export function readTables(buf) {
	const numTables = u16(buf, 4);
	const tables = {};
	for (let i = 0; i < numTables; i++) {
		const rec = 12 + i * 16;
		const tag = buf.toString('latin1', rec, rec + 4);
		tables[tag] = { offset: u32(buf, rec + 8), length: u32(buf, rec + 12) };
	}
	return tables;
}

// 解析 cmap，返回已映射到非零字形码位的码点数组（升序）
export function readCmap(buf) {
	const tables = readTables(buf);
	if (!tables.cmap) throw new Error('TTF 无 cmap 表');
	const base = tables.cmap.offset;
	const numTables = u16(buf, base + 2);
	const codepoints = new Set();

	for (let i = 0; i < numTables; i++) {
		const rec = base + 4 + i * 8;
		const sub = base + u32(buf, rec + 4);
		const format = u16(buf, sub);

		if (format === 4) {
			const segCountX2 = u16(buf, sub + 6);
			const segCount = segCountX2 / 2;
			const endsAt = sub + 14;
			const startsAt = endsAt + segCountX2 + 2;
			const deltasAt = startsAt + segCountX2;
			const rangeAt = deltasAt + segCountX2;
			for (let s = 0; s < segCount; s++) {
				const end = u16(buf, endsAt + s * 2);
				const start = u16(buf, startsAt + s * 2);
				if (end === 0xffff && start === 0xffff) continue;
				const ro = u16(buf, rangeAt + s * 2);
				const delta = u16(buf, deltasAt + s * 2);
				for (let c = start; c <= end; c++) {
					let gid = 0;
					if (ro === 0) {
						gid = (c + delta) & 0xffff;
					} else {
						const addr = rangeAt + s * 2 + ro + (c - start) * 2;
						const raw = u16(buf, addr);
						if (raw === 0) continue;
						gid = (raw + delta) & 0xffff;
					}
					if (gid !== 0) codepoints.add(c);
				}
			}
		} else if (format === 12) {
			const nGroups = u32(buf, sub + 8);
			for (let g = 0; g < nGroups; g++) {
				const grp = sub + 12 + g * 12;
				const start = u32(buf, grp);
				const end = u32(buf, grp + 4);
				const startGid = u32(buf, grp + 8);
				for (let c = start; c <= end; c++) {
					if (startGid + (c - start) !== 0) codepoints.add(c);
				}
			}
		} else if (format === 0) {
			const length = u16(buf, sub + 2);
			for (let c = 0; c < Math.min(length - 6, 256); c++) {
				if (buf[sub + 6 + c] !== 0) codepoints.add(c);
			}
		}
	}
	return [...codepoints].sort((a, b) => a - b);
}

// 读头部：unitsPerEm 与 numGlyphs，供体积/规模断言用
export function readHead(buf) {
	const tables = readTables(buf);
	if (!tables.head) throw new Error('TTF 无 head 表');
	if (!tables.maxp) throw new Error('TTF 无 maxp 表');
	return {
		unitsPerEm: u16(buf, tables.head.offset + 18),
		numGlyphs: u16(buf, tables.maxp.offset + 4),
		tables: Object.keys(tables).sort()
	};
}

export function readTtf(path) {
	const buf = readFileSync(path);
	return { buf, cmap: readCmap(buf), ...readHead(buf) };
}
