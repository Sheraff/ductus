// Prepares all drawings of whiteboard-comics and compares them with the ones in its repository.
//   node tests/site.ts [whiteboard-comics]
//
// If Chrome made those, letters are up to half a unit from where it put them, as Ductus places them more precisely.
// Everything else may only differ in how the last digit was rounded: a length by 0.1, a moment by 1 ms.
import { spawnSync } from 'node:child_process'
import { cpSync, existsSync, mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'

const comics = resolve(process.argv[2] ?? join(import.meta.dirname, '../../whiteboard-comics'))
const theirs = join(comics, 'drawings/ready')
if (!existsSync(theirs)) throw new Error(`${comics} is not whiteboard-comics`)
const folder = mkdtempSync(join(tmpdir(), 'ductus-'))
const ours = join(folder, 'ready')
const problems: string[] = []

/** Splits a file into its numbers, with the attribute each is in, and everything else. */
function dissect(text: string) {
	const numbers: { value: number, most: number }[] = []
	const rest = text.replace(/ (data-t|data-l|x|y|transform)=(\\?")([^"\\]*)/g, (_, name: string, quote: string, value: string) =>
		` ${name}=${quote}${value.replace(/-?\d+(\.\d+)?/g, number => {
			numbers.push({ value: Number(number), most: name === 'data-t' ? 1 : name === 'data-l' ? 0.1 : 0.5 })
			return '#'
		})}`)
	return { numbers, rest }
}

try {
	for (const part of ['source', 'alphabet', 'list.tsv']) cpSync(join(comics, 'drawings', part), join(folder, part), { recursive: true })
	const { status, stderr } = spawnSync(join(import.meta.dirname, '../ductus'), [folder], { encoding: 'utf8' })
	if (status !== 0) throw new Error(`ductus stopped with ${status}: ${stderr}`)
	const files = readdirSync(theirs).sort()
	if (String(files) !== String(readdirSync(ours).sort())) problems.push('not the same files')
	let [same, rounded, furthest] = [0, 0, 0]
	for (const file of files) {
		const [a, b] = [ours, theirs].map(folder => readFileSync(join(folder, file), 'utf8')) as [string, string]
		if (a === b) { same++; continue }
		const [x, y] = [dissect(a), dissect(b)]
		if (x.rest !== y.rest || x.numbers.length !== y.numbers.length) { problems.push(`${file}: not the same drawing`); continue }
		x.numbers.forEach(({ value, most }, i) => {
			const off = Math.abs(value - y.numbers[i]!.value)
			if (most === 0.5) furthest = Math.max(furthest, off)
			else if (off > 0) rounded++
			if (off > most + 1e-9) problems.push(`${file}: ${value} instead of ${y.numbers[i]!.value}`)
		})
	}
	console.log(`${files.length} files, ${same} identical, ${rounded} lengths and times rounded differently, letters at most ${furthest.toFixed(2)} away`)
} finally {
	rmSync(folder, { recursive: true, force: true })
}
for (const problem of problems) console.log(`BAD  ${problem}`)
process.exitCode = problems.length ? 1 : 0
