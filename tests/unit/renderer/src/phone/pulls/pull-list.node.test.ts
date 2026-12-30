// Was das Backlog zeigt (remote-control/19, 317); der Baum selbst steht in `tree-list.node.test.ts`.
import { expect, it } from 'vitest'
import { noFilter, pullLines, pullsIn, type PullFilter } from '@src/renderer/src/phone/pulls/pull-list'
import type { RemotePull } from '@src/shared/remote/pulls'

const pull = (id: string, part: Partial<RemotePull> = {}): RemotePull => ({
  id,
  title: id,
  project: 'minimap',
  stage: null,
  draft: true,
  review: false,
  blocked: false,
  blockers: [],
  ...part
})
const ids = (rows: RemotePull[], filter: Partial<PullFilter> = {}) =>
  pullLines(rows, { ...noFilter(), ...filter }).map(({ item, depth }) => '-'.repeat(depth) + item.id)

it('zeigt auf Wunsch nur ein Projekt', () => {
  const rows = [pull('a'), pull('b', { project: 'shop' })]
  expect(pullsIn(rows, 'shop').map(({ id }) => id)).toEqual(['b'])
  expect(pullsIn(rows, '')).toHaveLength(2)
})
it('zeigt mit dem Schalter nur, was dich braucht, das am längsten Wartende zuerst, ohne Baum', () => {
  const some = [
    pull('neu', { ci: 'failed', quietMs: 1 }),
    pull('ohne', { quietMs: 5 }),
    pull('unbekannt', { conflict: true }),
    pull('alt', { handover: 'question', quietMs: 9, under: 'ohne' })
  ]
  expect(ids(some)).toEqual(['neu', 'ohne', '-alt', 'unbekannt'])
  expect(ids(some, { waiting: true })).toEqual(['alt', 'neu', 'unbekannt'])
  expect(ids(some, { waiting: true, sort: 'own' })).toEqual(['alt', 'neu', 'unbekannt'])
})
it('zeigt eine Stufe als flache Liste in der gewählten Folge', () => {
  const some = [
    pull('a', { stage: 'design', quietMs: 3, place: 0 }),
    pull('b', { stage: 'design', quietMs: 1, place: 1, under: 'a' }),
    pull('c', { stage: 'in-review', quietMs: 2, ci: 'failed' }),
    pull('d', { stage: 'design' })
  ]
  expect(ids(some, { stage: 'design' })).toEqual(['b', 'a', 'd'])
  expect(ids(some, { stage: 'design', sort: 'own' })).toEqual(['d', 'a', 'b'])
  expect(ids(some, { stage: 'design', waiting: true })).toEqual([])
  expect(ids(some, { stage: 'in-review', waiting: true })).toEqual(['c'])
})
