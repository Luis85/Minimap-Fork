import { expect, it } from 'vitest'
import type { RemoteRow } from '@src/shared/remote'
import { besideAt, movedBeside } from '@src/renderer/src/phone/sessions/reorder'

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
