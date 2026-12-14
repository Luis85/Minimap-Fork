// Zeiten eines E2E-Laufs je Datei und je Fall, aus den Berichten `<stufe>-result.json`,
// die tests/e2e/run.mjs bei den Protokollen ablegt (artifacts/e2e/run-*/).
//
//   node scripts/measure/e2e-timings.mjs [<run-ordner>] [--top=15]
// Ohne Ordner: der jüngste unter artifacts/e2e/.
import { readdir, readFile, stat } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { fileTimings, slowestTests } from '../lib/e2e-timings.mjs'

const args = process.argv.slice(2)
const top = Number(args.find((arg) => arg.startsWith('--top='))?.slice(6) ?? 15)
const artifacts = resolve(import.meta.dirname, '../../artifacts/e2e')

async function latestRun() {
  const runs = (await readdir(artifacts)).filter((name) => name.startsWith('run-'))
  const dated = await Promise.all(
    runs.map(async (name) => ({ name, time: (await stat(join(artifacts, name))).mtimeMs }))
  )
  const latest = dated.sort((a, b) => b.time - a.time)[0]
  if (!latest) throw new Error(`Kein Lauf unter ${artifacts}.`)
  return join(artifacts, latest.name)
}

const run = args.find((arg) => !arg.startsWith('--')) ?? (await latestRun())
const reports = (await readdir(run)).filter((name) => name.endsWith('-result.json'))
if (!reports.length) throw new Error(`Keine Berichte *-result.json in ${run}.`)
const seconds = (ms) => `${(ms / 1000).toFixed(1)} s`.padStart(9)

for (const name of reports) {
  const report = JSON.parse(await readFile(join(run, name), 'utf8'))
  const files = fileTimings(report)
  const total = files.reduce((sum, file) => sum + file.ms, 0)
  console.log(`\n## ${name.replace('-result.json', '')}: ${seconds(total).trim()} in Fällen, ${files.length} Dateien`)
  for (const file of files.slice(0, top))
    console.log(`${seconds(file.ms)}  ${String(file.tests).padStart(3)} Fälle  ${file.file}`)
  console.log(`\nLangsamste Fälle:`)
  for (const test of slowestTests(report, top)) console.log(`${seconds(test.ms)}  ${test.file} › ${test.title}`)
}
