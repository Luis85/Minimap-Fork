// Eine Liste als Baum (remote-control/317), ohne zu wissen, was darin steht.
import { expect, it } from 'vitest'
import {
  foldedAll,
  foldState,
  toggled,
  treeRows,
  type TreeItem,
  type TreeSort
} from '@src/renderer/src/phone/tree-list'

const open = { shut: [] }
const items: TreeItem[] = [
  { id: 'a', quietMs: 90 },
  { id: 'b', quietMs: 50 },
  { id: 'a1', under: 'a', quietMs: 80 },
  { id: 'a2', under: 'a', quietMs: 70 },
  { id: 'a1x', under: 'a1', quietMs: 10 },
  { id: 'c' }
]
const shape = (list: TreeItem[], sort: TreeSort, folds = open as Parameters<typeof treeRows>[2]) =>
  treeRows(list, sort, folds).map(({ item, depth }) => '-'.repeat(depth) + item.id)

it('ordnet nach der letzten Aktivität: Für einen Baum zählt das Neueste in ihm, auch unter Geschwistern', () => {
  expect(shape(items, 'activity')).toEqual(['a', '-a1', '--a1x', '-a2', 'b', 'c'])
  const quiet = items.map((item) => (item.id === 'a1x' ? { ...item, quietMs: 75 } : item))
  expect(shape(quiet, 'activity')).toEqual(['b', 'a', '-a2', '-a1', '--a1x', 'c'])
})

it('zeigt die eigene Reihenfolge auf jeder Ebene, Neue oben', () => {
  const places: Record<string, number> = { c: 0, b: 1, a: 2, a2: 3, a1: 4 }
  const own = items.map((item) => ({ ...item, place: places[item.id] }))
  expect(shape(own, 'own')).toEqual(['c', 'b', 'a', '-a2', '-a1', '--a1x'])
  const fresh = [...own, { id: 'neu', quietMs: 9 }, { id: 'neuer', quietMs: 1 }, { id: 'a3', under: 'a', quietMs: 5 }]
  expect(shape(fresh, 'own')).toEqual(['neuer', 'neu', 'c', 'b', 'a', '-a3', '-a2', '-a1', '--a1x'])
})

it('stellt nach oben, wessen Übergeordneter nicht in der Liste steht', () => {
  expect(shape([{ id: 'x', under: 'weg' }], 'activity')).toEqual(['x'])
})

it('klappt einzeln zu und nennt, was darunter steht', () => {
  const folds = toggled(open, 'a')
  const [top] = treeRows(items, 'activity', folds)
  expect(shape(items, 'activity', folds)).toEqual(['a', 'b', 'c'])
  expect(top?.shut).toBe(true)
  expect(top?.below.map(({ id }) => id)).toEqual(['a1', 'a1x', 'a2'])
  expect(shape(items, 'activity', toggled(folds, 'a'))).toHaveLength(6)
  // Was keinen mehr unter sich hat, ist nicht zugeklappt.
  expect(treeRows([{ id: 'a' }], 'activity', folds)[0]?.shut).toBe(false)
})

it('klappt alles zu und stellt danach wieder her, was davor offen war', () => {
  const before = toggled(open, 'a1')
  expect(foldState(items, before)).toBe('open')
  const shut = foldedAll(items, before)
  expect(foldState(items, shut)).toBe('shut')
  expect(shape(items, 'activity', shut)).toEqual(['a', 'b', 'c'])
  // Wer danach einen Baum öffnet, sieht nur dessen nächste Ebene.
  expect(shape(items, 'activity', toggled(shut, 'a'))).toEqual(['a', '-a1', '-a2', 'b', 'c'])
  expect(foldedAll(items, shut)).toEqual({ shut: ['a1'] })
  expect(foldState([{ id: 'a' }], open)).toBe('none')
})
