/** Die Zuordnung von Zweigen im Ausschnitt eines Handyverlaufs. */
import { expect, it } from 'vitest'
import type { RemoteRow } from '@src/shared/remote'
import { branchesIn, turnAt } from '@src/renderer/src/phone/chat/chat-tree'

const branch = (id: string, turn?: string) => {
  const row: RemoteRow = { id, title: id, project: 'Baum', provider: 'codex', kind: 'native', status: 'free' }
  return { row, turn }
}

const ends = [
  { at: 5, turn: 'vorher' },
  { at: 7, turn: 'a' },
  { at: 7, turn: 'b' },
  { at: 10, turn: 'c' }
]

it('findet das erste Ende strikt hinter der Zeile, auch bei gleichen Enden', () => {
  expect([4, 5, 6, 7, 9, 10].map((key) => turnAt(ends, key))).toEqual(['vorher', 'a', 'a', 'c', 'c', undefined])
  expect(turnAt(undefined, 5)).toBeUndefined()
})

it('ordnet nach Auftrag und innerhalb des Auftrags nach Zweig, auch bei Lücken zwischen Zeilen', () => {
  const first = branch('1', 'a')
  const second = branch('2', 'a')
  const other = branch('3', 'b')
  const last = branch('4', 'c')
  const loose = branch('5')
  const branches = [other, first, loose, last, second, branch('6', 'vorher'), branch('7', 'später')]
  const { after, rest } = branchesIn([5, 8, 10], ends, branches)
  expect([...after]).toEqual([
    [5, [first.row, second.row, other.row]],
    [8, [last.row]]
  ])
  expect(rest).toEqual([loose.row])
  expect(branchesIn([], undefined, branches)).toEqual({ after: new Map(), rest: [loose.row] })
})

it('liest ohne zugeordnete Zweige keine Zeilenschlüssel und sucht mit Zweigen nur vorwärts', () => {
  const turns = Array.from({ length: 250 }, (_, i) => ({ at: 2 * i + 2, turn: String(i) }))
  let reads = 0
  const keys = new Proxy(
    Array.from({ length: 500 }, (_, i) => i),
    {
      get(target, property, receiver) {
        if (typeof property === 'string' && /^\d+$/.test(property)) reads++
        return Reflect.get(target, property, receiver)
      }
    }
  )
  branchesIn(keys, turns, [branch('lose')])
  expect(reads).toBe(0)
  const { after } = branchesIn(
    keys,
    turns,
    turns.map(({ turn }) => branch(turn, turn))
  )
  expect(after.size).toBe(turns.length)
  expect(reads).toBeLessThanOrEqual(keys.length + 2 * turns.length)
})
