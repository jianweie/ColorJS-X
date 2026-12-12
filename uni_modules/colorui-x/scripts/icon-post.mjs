// 只改容器里的 post 表：cmap / glyf / loca / hmtx / hhea / head / maxp / name / OS/2 / GSUB 的数据区逐字节搬运，
// 重建 sfnt 目录（条目按 tag 升序、数据区按原物理顺序重排、4 字节对齐），重算各表校验和与 head.checkSumAdjustment。
// head.created / head.modified 不写：沿用构建器 svg2ttf 产出的时间戳，本模块无时间源、无随机源，输出只取决于输入字节。

const SFNT_TRUETYPE = 0x00010000
const CHECKSUM_MAGIC = 0xb1b0afba
const POST_V2 = 0x00020000
const POST_V3 = 0x00030000
const POST_V3_BYTES = 32
const HEAD_ADJUSTMENT_AT = 8
const HEAD_MIN_BYTES = HEAD_ADJUSTMENT_AT + 4
const TAG_RE = /^[\x20-\x7E]{4}$/

const u16 = (buf, at) => buf.readUInt16BE(at)
const u32 = (buf, at) => buf.readUInt32BE(at)

/** 表校验和：按 4 字节大端累加，尾不足 4 字节补 0 */
function tableChecksum(data) {
	let sum = 0
	for (let i = 0; i < Math.ceil(data.length / 4); i++) {
		const at = i * 4
		const word = ((data[at] << 24) | ((data[at + 1] || 0) << 16) | ((data[at + 2] || 0) << 8) | (data[at + 3] || 0)) >>> 0
		sum = (sum + word) >>> 0
	}
	return sum >>> 0
}

/** 读表目录：只认 TrueType，目录边界与每条表跨度都必须在文件内，tag 不得重复，表须对齐且不重叠 */
function parseDirectory(buf) {
	if (buf.length < 12) throw new Error(`字体只有 ${buf.length} B，不足 12 B 的 sfnt 头`)
	const sfntVersion = u32(buf, 0)
	if (sfntVersion !== SFNT_TRUETYPE) {
		throw new Error(`不是 TrueType 字体：sfnt 版本 0x${sfntVersion.toString(16)}，要求 0x${SFNT_TRUETYPE.toString(16)}`)
	}
	const numTables = u16(buf, 4)
	if (numTables === 0) throw new Error('表目录为空：numTables=0')
	const dirEnd = 12 + numTables * 16
	if (dirEnd > buf.length) throw new Error(`表目录被截断：声明 ${numTables} 张表需 ${dirEnd} B，实有 ${buf.length} B`)
	const tables = []
	const seen = new Set()
	for (let i = 0; i < numTables; i++) {
		const rec = 12 + i * 16
		const tag = buf.toString('latin1', rec, rec + 4)
		if (!TAG_RE.test(tag)) throw new Error(`表记录第 ${i + 1} 条 tag 非法：${JSON.stringify(tag)}`)
		if (seen.has(tag)) throw new Error(`表记录重复：${tag}`)
		seen.add(tag)
		const offset = u32(buf, rec + 8)
		const length = u32(buf, rec + 12)
		if (length === 0) throw new Error(`表 ${tag} 长度为 0`)
		if (offset % 4 !== 0) throw new Error(`表 ${tag} 偏移未按 4 字节对齐：${offset}`)
		if (offset < dirEnd || offset + length > buf.length) {
			throw new Error(`表 ${tag} 越界：偏移 ${offset} + 长度 ${length} 超出 ${buf.length} B（目录止于 ${dirEnd} B）`)
		}
		tables.push({ tag, offset, length })
	}
	tables.sort((a, b) => a.offset - b.offset)
	for (let i = 1; i < tables.length; i++) {
		const prior = tables[i - 1]
		const current = tables[i]
		if (current.offset < prior.offset + prior.length) {
			throw new Error(`表 ${prior.tag} 与 ${current.tag} 数据范围重叠`)
		}
	}
	return { sfntVersion, tables }
}

/**
 * post 2.0 → 3.0：返回新的 TrueType 字节；已经是合法 post 3.0 的输入原样返回（幂等）。
 * 其余 post 版本、畸形目录、缺 head/post、head 装不下校验值、post 不足 32 B 一律抛错，不猜、不补。
 */
export function stripPostGlyphNames(buf) {
	if (!Buffer.isBuffer(buf)) throw new Error('stripPostGlyphNames 需要 Buffer')
	const { sfntVersion, tables } = parseDirectory(buf)
	const byTag = new Map(tables.map((t) => [t.tag, t]))
	const head = byTag.get('head')
	const post = byTag.get('post')
	if (!head) throw new Error('缺必需表 head')
	if (!post) throw new Error('缺必需表 post')
	if (head.length < HEAD_MIN_BYTES) throw new Error(`head 表只有 ${head.length} B，装不下 checkSumAdjustment`)
	if (post.length < POST_V3_BYTES) throw new Error(`post 表只有 ${post.length} B，不足 32 B 表头`)

	const postVersion = u32(buf, post.offset)
	if (postVersion === POST_V3) {
		if (post.length !== POST_V3_BYTES) throw new Error(`post 是 3.0 但表长 ${post.length} B ≠ ${POST_V3_BYTES} B`)
		return buf
	}
	if (postVersion !== POST_V2) {
		throw new Error(`post 版本 0x${postVersion.toString(16)} 不在可处理范围（只认 2.0 与 3.0）`)
	}

	// 32 字节表头：版本号换成 3.0，其余 28 字节（斜体角、下划线、等宽标志、内存提示）照抄
	const slimPost = Buffer.alloc(POST_V3_BYTES)
	slimPost.writeUInt32BE(POST_V3, 0)
	buf.copy(slimPost, 4, post.offset + 4, post.offset + POST_V3_BYTES)

	// 数据区按原物理顺序重排（减少无谓位移），每条表 4 字节对齐
	const placed = new Map()
	const chunks = []
	let cursor = 12 + tables.length * 16
	for (const t of tables) {
		const data = t.tag === 'post' ? slimPost : Buffer.from(buf.subarray(t.offset, t.offset + t.length))
		const pad = (4 - (cursor % 4)) % 4
		if (pad) {
			chunks.push(Buffer.alloc(pad))
			cursor += pad
		}
		placed.set(t.tag, { offset: cursor, data })
		chunks.push(data)
		cursor += data.length
	}

	// head 的表校验和按「调整值记为 0」计算（规范要求），故先把副本里这一项清零
	const headPlaced = placed.get('head')
	headPlaced.data.writeUInt32BE(0, HEAD_ADJUSTMENT_AT)

	const out = Buffer.alloc(cursor)
	out.writeUInt32BE(sfntVersion, 0)
	out.writeUInt16BE(tables.length, 4)
	const maxPow2 = 2 ** Math.floor(Math.log2(tables.length))
	out.writeUInt16BE(maxPow2 * 16, 6)
	out.writeUInt16BE(Math.log2(maxPow2), 8)
	out.writeUInt16BE(tables.length * 16 - maxPow2 * 16, 10)
	Buffer.concat(chunks).copy(out, 12 + tables.length * 16)

	// 目录条目按 tag 升序（与原文件一致），偏移与长度取重排后的值
	const sorted = tables.slice().sort((a, b) => (a.tag < b.tag ? -1 : a.tag > b.tag ? 1 : 0))
	sorted.forEach((t, i) => {
		const p = placed.get(t.tag)
		const rec = 12 + i * 16
		out.write(t.tag, rec, 4, 'latin1')
		out.writeUInt32BE(tableChecksum(p.data), rec + 4)
		out.writeUInt32BE(p.offset, rec + 8)
		out.writeUInt32BE(p.data.length, rec + 12)
	})

	// 全文件校验：此时 out 里的调整值为 0，用它反推调整值，使整包校验和落回 0xB1B0AFBA
	const adjustment = (CHECKSUM_MAGIC - tableChecksum(out)) >>> 0
	out.writeUInt32BE(adjustment, headPlaced.offset + HEAD_ADJUSTMENT_AT)
	return out
}
