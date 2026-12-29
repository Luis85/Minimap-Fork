// Vom Projektstamm mit Node 24 und --expose-gc ausführen. Nur künstliche Daten.
import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, rmdirSync, statSync, unlinkSync } from 'node:fs'
import { readJsonFileChecked, writeJsonFile } from '../../../../src/main/adapters/app-data/json-file.ts'

assert.ok(global.gc, 'Bitte mit --expose-gc starten')
mkdirSync('artifacts/tmp', { recursive: true })
const dir = mkdtempSync('artifacts/tmp/verlauf-')
const file = dir + '/probe.json'
const text = 'a'.repeat(2048)
const median = values => values.sort((a, b) => a - b)[Math.floor(values.length / 2)]

function measure(entries) {
  const snapshot = { format: 1, entries }
  writeJsonFile(file, snapshot)
  const bytes = statSync(file).size
  const samples = []
  for (let run = 0; run < 10; run++) {
    entries[0].text = run % 2 ? text : 'b'.repeat(text.length)
    global.gc()
    const before = process.memoryUsage().heapUsed
    const start = performance.now()
    const previous = readJsonFileChecked(file)
    writeJsonFile(file, snapshot)
    const ms = performance.now() - start
    const heap = process.memoryUsage().heapUsed - before
    assert.equal(previous.value.entries[0].text[0], run % 2 ? 'b' : 'a')
    assert.deepEqual(readJsonFileChecked(file).value, snapshot)
    if (run) samples.push({ ms, heap })
  }
  return { bytes, ms: median(samples.map(s => s.ms)), MiB: median(samples.map(s => s.heap)) / 2 ** 20 }
}

try {
  for (const count of [100, 1000, 5000]) {
    const entries = Array.from({ length: count }, (_, id) => ({ id, text }))
    console.log(count, { gesamt: measure(entries), einzeln: measure([entries[0]]) })
  }
} finally {
  try {
    unlinkSync(file)
  } catch (error) {
    if (error.code !== 'ENOENT') throw error
  }
  rmdirSync(dir)
}
