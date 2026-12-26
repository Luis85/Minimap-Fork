import { expect, it } from 'vitest'
import type { RemoteRow } from '@src/shared/remote'
import { isReadOnly, projectsOf, sessionGroups, type ChatGroup } from '@src/renderer/src/phone/sessions/session-groups'

const row = (id: string, status: RemoteRow['status']): RemoteRow => ({
  id,
  status,
  title: id,
  project: 'minimap',
  provider: 'codex',
  kind: 'native'
})

const shown = (groups: ChatGroup[]) => groups.map(({ key, trees }) => [key, trees.map(({ front }) => front.id)])

it('stellt oben hin, was dich braucht, und lässt leere Gruppen weg', () => {
  const groups = sessionGroups([row('a', 'free'), row('b', 'needs-you'), row('c', 'free')])
  expect(shown(groups)).toEqual([
    ['needs-you', ['b']],
    ['free', ['a', 'c']]
  ])
})

const usual = { group: 'status', sort: 'newest' } as const

it('stellt Favoriten mit ihrem ganzen Gespräch nach oben und nennt sie nur dort', () => {
  const branch = { ...row('b', 'needs-you'), origins: [{ session: 'a' }], favorite: true as const }
  expect(shown(sessionGroups([row('a', 'free'), branch, row('c', 'free')]))).toEqual([
    ['favorite', ['b']],
    ['free', ['c']]
  ])
})

it('gruppiert nach Projekt, nach Pull Request oder gar nicht', () => {
  const pull = { id: 'p7', number: 7, title: 'Suche', project: 'shop' } as RemoteRow['pull']
  const rows = [
    { ...row('a', 'free'), project: 'shop', pull },
    row('b', 'running'),
    { ...row('c', 'running'), project: 'shop' }
  ]
  expect(shown(sessionGroups(rows, { ...usual, group: 'project' }))).toEqual([
    ['project:minimap', ['b']],
    ['project:shop', ['a', 'c']]
  ])
  expect(shown(sessionGroups(rows, { ...usual, group: 'pull' }))).toEqual([
    ['p7', ['a']],
    ['none', ['b', 'c']]
  ])
  expect(shown(sessionGroups(rows, { ...usual, group: 'none' }))).toEqual([['none', ['a', 'b', 'c']]])
})

it('sortiert nach der letzten Aktivität des ganzen Gesprächs oder dem Titel; ohne Zeit steht am Ende', () => {
  const rows = [
    { ...row('b', 'free'), quietMs: 50 },
    { ...row('neu', 'free'), quietMs: 1, origins: [{ session: 'b' }] },
    row('c', 'free'),
    { ...row('a', 'free'), quietMs: 20 }
  ]
  const roots = (sort: 'newest' | 'oldest' | 'title') =>
    sessionGroups(rows, { group: 'none', sort })[0]!.trees.map(({ root }) => root.id)
  expect(roots('newest')).toEqual(['b', 'a', 'c'])
  expect(roots('oldest')).toEqual(['a', 'b', 'c'])
  expect(roots('title')).toEqual(['a', 'b', 'c'])
})

it('nennt jedes Projekt einmal, nach dem Alphabet', () => {
  const shop = { ...row('b', 'free'), project: 'shop' }
  expect(projectsOf([shop, row('a', 'free'), { ...shop, id: 'c' }])).toEqual(['minimap', 'shop'])
})

it('erkennt, wo sich nur lesen lässt', () => {
  expect((['chat', 'terminal', undefined] as const).map((place) => isReadOnly({ place }))).toEqual([
    false,
    false,
    false
  ])
  expect((['external', 'background', 'vscode', 'desktop'] as const).every((place) => isReadOnly({ place }))).toBe(true)
  expect(isReadOnly({ place: 'chat', closed: true })).toBe(true)
})
