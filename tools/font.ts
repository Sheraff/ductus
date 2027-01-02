// Writes src/font_data.blood: the font of whiteboard-comics, which the program carries with it.
//   node tools/font.ts [whiteboard-comics]
// Only needed when the font changes.
import { readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { inflateSync } from 'node:zlib'

const comics = resolve(process.argv[2] ?? join(import.meta.dirname, '../../whiteboard-comics'))

/** A font file with only the tables that the program reads. A .woff has the same tables, compressed one by one. */
function readFont(woff: Buffer) {
	const tables = Array.from({ length: woff.readUInt16BE(12) }, (_, i) => {
		const at = 44 + i * 20
		const [offset, packed, size] = [woff.readUInt32BE(at + 4), woff.readUInt32BE(at + 8), woff.readUInt32BE(at + 12)]
		const data = woff.subarray(offset, offset + packed)
		return { tag: woff.toString('latin1', at, at + 4), data: packed < size ? inflateSync(data) : data }
	}).filter(({ tag }) => ['cmap', 'glyf', 'head', 'hhea', 'hmtx', 'kern', 'loca', 'maxp'].includes(tag))
	const head = Buffer.alloc(12 + tables.length * 16)
	woff.copy(head, 0, 4, 8)
	head.writeUInt16BE(tables.length, 4)
	let end = head.length
	const body = tables.map(({ tag, data }, i) => {
		const at = 12 + i * 16
		head.write(tag, at, 'latin1')
		head.writeUInt32BE(end, at + 8)
		head.writeUInt32BE(data.length, at + 12)
		const padded = Buffer.concat([data, Buffer.alloc(-data.length & 3)])
		end += padded.length
		return padded
	})
	return Buffer.concat([head, ...body])
}

const font = readFont(readFileSync(join(comics, 'node_modules/@fontsource/permanent-marker/files/permanent-marker-latin-400-normal.woff')))
const bytes = [...font].map(byte => `\\x${byte.toString(16).padStart(2, '0')}`).join('')

writeFileSync(join(import.meta.dirname, '../src/font_data.blood'), `/// Written by tools/font.ts.
namespace ductus

/// Permanent Marker by Font Diner, under the Apache License 2.0. A TrueType file without the tables nobody reads here.
pub const FONT: [u8; ${font.length}] = b"${bytes}"
`)
console.log(`${font.length} bytes`)
