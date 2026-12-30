// Zugriffe auf Zeilenschlüssel zählen, unabhängig von der Geschwindigkeit des Rechners.
import assert from 'node:assert/strict'
import { branchesIn, turnAt } from '../../../../src/renderer/src/phone/chat/chat-tree.ts'

for (const count of [100, 250, 1000, 5000]) {
  const keys = Array.from({ length: 2 * count }, (_, i) => i)
  const turns = Array.from({ length: count }, (_, i) => ({ at: 2 * i + 2, turn: String(i) }))
  const rows = turns.map(({ turn }) => ({ turn, row: { id: turn } }))
  let reads = 0
  const tracked = new Proxy(keys, {
    get(target, property) {
      if (typeof property === 'string' && /^\d+$/.test(property)) reads++
      return target[property]
    }
  })
  for (const branches of [[], rows.slice(0, 1), rows]) {
    reads = 0
    const { after, rest } = branchesIn(tracked, turns, branches)
    assert.equal(after.size, branches.length)
    assert.equal(rest.length, 0)
    for (const { turn, row } of branches) assert.deepEqual(after.get(2 * Number(turn) + 1), [row])
    console.log({ count, branches: branches.length, reads })
  }
  for (const key of keys) assert.equal(turnAt(turns, key), String(Math.floor(key / 2)))
}
