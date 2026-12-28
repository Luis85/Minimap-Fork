// „Nach Aufbau“ (remote-control/319): der Baum aus Quell- und Ziel-Branch.
import { expect, it } from 'vitest'
import { pullsBelow, stacked, stackGroups } from '@src/renderer/src/phone/pulls/pull-stack'
import { treeRows } from '@src/renderer/src/phone/tree-list'
import type { RemotePull } from '@src/shared/remote/pulls'

const pull = (id: string, base?: string, more: Partial<RemotePull> = {}): RemotePull => ({
  id,
  title: id,
  project: 'shop',
  stage: null,
  draft: false,
  review: false,
  blocked: false,
  blockers: [],
  branch: id,
  ...(base !== undefined && { base }),
  ...more
})
/** Je Ziel die Zeilen mit Einzug. */
const shape = (rows: RemotePull[]) =>
  stackGroups(treeRows(stacked(rows), 'stack', { shut: [] })).map(({ base, lines }) => [
    base,
    ...lines.map(({ item, depth }) => '-'.repeat(depth) + item.id)
  ])

it('stellt jeden unter den, in dessen Branch er geht', () => {
  const rows = [pull('c', 'b'), pull('a', 'main'), pull('b', 'a'), pull('d', 'a')]
  expect(shape(rows)).toEqual([['main', 'a', '-b', '--c', '-d']])
})

it('stellt oben unter den Namen des Branches, wozu es keinen offenen Pull Request gibt', () => {
  const rows = [
    pull('a', 'main', { quietMs: 5 }),
    pull('b', 'release', { quietMs: 1 }),
    pull('c', 'main', { quietMs: 3 }),
    pull('d', undefined, { quietMs: 9 })
  ]
  expect(shape(rows)).toEqual([
    ['release', 'b'],
    ['main', 'c', 'a'],
    [undefined, 'd']
  ])
})

it('verliert bei einem Kreis keinen Eintrag und endet', () => {
  const rows = [pull('a', 'c'), pull('b', 'a'), pull('c', 'b'), pull('selbst', 'selbst'), pull('unten', 'b')]
  const shown = shape(rows).flatMap(([, ...lines]) => lines)
  expect(shown.map((line) => line?.replace(/^-+/, '')).toSorted()).toEqual(['a', 'b', 'c', 'selbst', 'unten'])
  expect(shown.filter((line) => !line?.startsWith('-'))).toHaveLength(2)
})

it('verbindet nur Branches desselben Projekts, und ohne bekannten Branch keinen', () => {
  const { branch: _branch, ...fork } = pull('main')
  const rows = [pull('a', 'main'), pull('b', 'a', { project: 'blog' }), fork]
  expect(pullsBelow(rows).size).toBe(0)
})

it('übersieht die eigene Ordnung, ohne sie zu ändern', () => {
  const rows = [pull('a', 'main', { under: 'b', place: 0 }), pull('b', 'a', { place: 1 })]
  expect(shape(rows)).toEqual([['main', 'a', '-b']])
  expect(rows[0]).toMatchObject({ under: 'b', place: 0 })
})
