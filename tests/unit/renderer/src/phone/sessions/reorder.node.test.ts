import { expect, it } from 'vitest'
import type { RemoteRow } from '@src/shared/remote'
import { besideAt, giveWay, movedBeside, targetOf } from '@src/renderer/src/phone/sessions/reorder'

// Drei Zeilen von 60, 100 und 60 px.
const slots = [
  { top: 0, height: 60 },
  { top: 60, height: 100 },
  { top: 160, height: 60 }
]

it('wechselt die Stelle, sobald die Mitte der gezogenen Zeile die Mitte einer anderen überquert', () => {
  expect([0, 79, 81, 159, 161, 900].map((dy) => targetOf(slots, 0, dy))).toEqual([0, 0, 1, 1, 2, 2])
  expect([0, -79, -81, -900].map((dy) => targetOf(slots, 2, dy))).toEqual([2, 2, 1, 0])
  expect(targetOf(slots, 7, 10)).toBe(7)
})

it('schiebt nur die Zeilen zwischen alter und neuer Stelle', () => {
  expect([0, 1, 2, 3].map((at) => giveWay(at, { from: 0, to: 2 }, 60))).toEqual([0, -60, -60, 0])
  expect([0, 1, 2, 3].map((at) => giveWay(at, { from: 2, to: 1 }, 60))).toEqual([0, 60, 0, 0])
})

it('nennt das Gespräch darüber, ganz oben das darunter', () => {
  expect(besideAt(['a', 'b', 'c'], 0, 2)).toEqual({ beside: 'c', side: 'after' })
  expect(besideAt(['a', 'b', 'c'], 2, 1)).toEqual({ beside: 'a', side: 'after' })
  expect(besideAt(['a', 'b', 'c'], 2, 0)).toEqual({ beside: 'a', side: 'before' })
  expect(besideAt(['a'], 0, 0)).toBeUndefined()
})

it('stellt um, ohne die Folge der übrigen zu ändern', () => {
  const rows = ['a', 'b', 'c', 'd'].map((id, rank) => ({ id, rank }) as RemoteRow)
  const after = (id: string, beside: string, side: 'before' | 'after') =>
    movedBeside(rows, id, { beside, side })
      .toSorted((a, b) => a.rank! - b.rank!)
      .map((row) => row.id)
      .join('')
  expect(after('d', 'a', 'before')).toBe('dabc')
  expect(after('a', 'c', 'after')).toBe('bcad')
  expect(after('a', 'weg', 'after')).toBe('abcd')
})
