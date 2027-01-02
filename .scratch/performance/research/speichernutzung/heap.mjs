// Eine Zuordnung pro Messung. Die alte Fassung optional aus dem lokalen Vergleichsverzeichnis laden.
import assert from 'node:assert/strict'
import { branchesIn as current } from '../../../../src/renderer/src/phone/chat/chat-tree.ts'

assert.ok(global.gc, 'Bitte mit --expose-gc starten')
const branchesIn = process.argv.includes('--vorher')
  ? (await import('../../../../artifacts/tmp/chatbaum-372.ts')).branchesIn
  : current
const keys = Array.from({ length: 500 }, (_, i) => i)
const turns = Array.from({ length: 250 }, (_, i) => ({ at: 2 * i + 2, turn: String(i) }))

for (const count of [0, 1, 250]) {
  const branches = turns.slice(0, count).map(({ turn }) => ({ turn, row: { id: turn } }))
  const samples = []
  for (let run = 0; run < 35; run++) {
    global.gc()
    const before = process.memoryUsage().heapUsed
    const result = branchesIn(keys, turns, branches)
    const bytes = process.memoryUsage().heapUsed - before
    assert.equal(result.after.size, count)
    if (run >= 10) samples.push(bytes)
  }
  console.log({ branches: count, bytes: samples.sort((a, b) => a - b)[12] })
}
