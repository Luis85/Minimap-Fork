// Die Rangfolge von Epics und Features auf dem Handy vorausgerechnet (remote-control/327).
import { expect, it } from 'vitest'
import type { RemoteEpic, RemoteFeature } from '@src/shared/remote/pulls'
import { canRise, ranksAfter, type RankMove } from '@src/renderer/src/phone/pulls/feature-order'

const epic = (id: string, project = 'A', part: Partial<RemoteEpic> = {}): RemoteEpic => ({
  ...{ id, project, title: id },
  ...part
})
const feature = (id: string, above?: string, project = 'A'): RemoteFeature => ({
  ...{ id, title: id, project, tickets: { open: 0, built: 0, human: 0 } },
  ...(above && { epic: above })
})
const list = {
  epics: [epic('x', 'B'), epic('bau'), epic('netz'), epic('neu', 'A', { fixed: true })],
  features: [
    ...[feature('b1', 'bau', 'B'), feature('a', 'bau'), feature('n', 'netz'), feature('b', 'bau'), feature('c', 'bau')],
    ...[feature('u', 'neu'), feature('v', 'neu'), feature('ohne')]
  ]
}
const after = (kind: RankMove['kind'], id: string, spot: RankMove['spot'], project = 'A') => {
  const { epics = [], features = [] } = ranksAfter(list, { kind, id, spot, project })
  return (kind === 'epic' ? epics : features).map((one) => one.id).join(' ')
}

it('setzt ein Feature neben eines seines Epics und ein Epic neben eines seines Projekts', () => {
  expect(after('feature', 'c', { how: 'before', at: 'a' })).toBe('b1 c a n b u v ohne')
  expect(after('feature', 'a', { how: 'after', at: 'b' })).toBe('b1 n b a c u v ohne')
  expect(after('feature', 'c', { how: 'top' })).toBe('b1 c a n b u v ohne')
  expect(after('epic', 'netz', { how: 'top' })).toBe('x netz bau neu')
})

it('lässt alles, wie es ist, wenn die Stelle zu einem anderen Epic oder Projekt gehört', () => {
  expect(after('feature', 'a', { how: 'before', at: 'n' })).toBe('b1 a n b c u v ohne')
  expect(after('epic', 'bau', { how: 'before', at: 'x' })).toBe('x bau netz neu')
  expect(after('feature', 'weg', { how: 'top' })).toBe('b1 a n b c u v ohne')
})

it('bietet „Nach ganz oben“ nur, wo es etwas ändert und der Rechner ordnen kann', () => {
  const [other, bau, netz, fixed] = list.epics
  expect([other, bau, netz, fixed].map((one) => canRise(list, one!))).toEqual([false, false, true, false])
  expect(list.features.filter((one) => canRise(list, one)).map(({ id }) => id)).toEqual(['b', 'c'])
})
