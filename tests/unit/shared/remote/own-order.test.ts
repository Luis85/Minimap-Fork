/** Die Regel des eigenen Baums (remote-control/317): wer unter wem steht, und in welcher Folge. */
import { expect, it } from 'vitest'
import { moved, openAbove } from '@src/shared/remote/own-order'

const none = { under: {}, order: [] }
const all = { seen: [], isOpen: () => true }

it('lässt die Kinder eines gemergten oder geschlossenen eine Ebene nach oben rücken', () => {
  const own = { under: { b: 'a', c: 'b', d: 'c' }, order: [] }
  const but =
    (...gone: string[]) =>
    (id: string) =>
      !gone.includes(id)
  expect(openAbove(own, 'd', but())).toBe('c')
  expect(openAbove(own, 'd', but('c'))).toBe('b')
  expect(openAbove(own, 'd', but('b', 'c'))).toBe('a')
  expect(openAbove(own, 'b', but('a'))).toBeUndefined()
})

it('kommt mit einem Kreis aus einer beschädigten Datei zurecht', () => {
  const own = { under: { a: 'b', b: 'a', c: 'a' }, order: [] }
  for (const id of ['a', 'b']) expect(openAbove(own, id, () => true)).toBeUndefined()
  expect(openAbove(own, 'c', () => true)).toBe('a')
  expect(openAbove(own, 'c', () => false)).toBeUndefined()
})

it('stellt niemanden unter sich selbst oder eines seiner Kinder', () => {
  const own = { under: { b: 'a', c: 'b' }, order: ['a', 'b', 'c'] }
  for (const at of ['a', 'b', 'c'])
    for (const how of ['into', 'before', 'after'] as const) expect(moved(own, 'a', { how, at }, all)).toBeUndefined()
  expect(moved(own, 'c', { how: 'into', at: 'a' }, all)?.under).toEqual({ b: 'a', c: 'a' })
})

it('setzt neben einen anderen, auf dessen Ebene, und nach ganz oben', () => {
  const own = { under: { b: 'a' }, order: ['a', 'b', 'c'] }
  expect(moved(own, 'c', { how: 'before', at: 'b' }, all)).toEqual({
    under: { b: 'a', c: 'a' },
    order: ['a', 'c', 'b']
  })
  expect(moved(own, 'b', { how: 'after', at: 'c' }, all)).toEqual({ under: {}, order: ['a', 'c', 'b'] })
  expect(moved(own, 'b', { how: 'top' }, all)).toEqual({ under: {}, order: ['b', 'a', 'c'] })
  // Untergeordnet steht es zuoberst: Dort öffnet sich beim Ziehen die Lücke.
  expect(moved(own, 'c', { how: 'into', at: 'a' }, all)).toEqual({ under: { b: 'a', c: 'a' }, order: ['c', 'a', 'b'] })
})

it('beginnt die Reihenfolge mit dem, was zu sehen war, und stellt Neue davor', () => {
  const seen = ['c', 'a', 'b']
  expect(moved(none, 'b', { how: 'before', at: 'a' }, { ...all, seen })?.order).toEqual(['c', 'b', 'a'])
  const own = { under: {}, order: ['a', 'b'] }
  expect(moved(own, 'b', { how: 'before', at: 'a' }, { ...all, seen })?.order).toEqual(['c', 'b', 'a'])
  // Unterordnen allein legt keine Reihenfolge fest.
  expect(moved(none, 'b', { how: 'into', at: 'a' }, all)).toEqual({ under: { b: 'a' }, order: [] })
})

it('richtet sich neben einem gehobenen Kind nach der Ebene, auf der es zu sehen ist', () => {
  const own = { under: { b: 'a', c: 'b' }, order: ['a', 'b', 'c', 'd'] }
  const isOpen = (id: string) => id !== 'b'
  expect(moved(own, 'd', { how: 'after', at: 'c' }, { seen: [], isOpen })?.under).toEqual({ b: 'a', c: 'b', d: 'a' })
})
