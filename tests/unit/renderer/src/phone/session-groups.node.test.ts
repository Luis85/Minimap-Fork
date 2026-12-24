import { expect, it } from 'vitest'
import type { RemoteRow } from '@src/shared/remote'
import { providerOf, sessionGroups } from '@src/renderer/src/phone/session-groups'

const row = (id: string, status: RemoteRow['status']): RemoteRow => ({
  id,
  status,
  title: id,
  project: 'minimap',
  provider: 'codex',
  kind: 'native'
})

it('stellt oben hin, was dich braucht, und lässt leere Gruppen weg', () => {
  const groups = sessionGroups([row('a', 'free'), row('b', 'needs-you'), row('c', 'free')])
  expect(groups.map(({ status, rows }) => [status, rows.map(({ id }) => id)])).toEqual([
    ['needs-you', ['b']],
    ['free', ['a', 'c']]
  ])
})

it('kennt Sessions aus einem Terminal als Claude', () => {
  expect(providerOf({ provider: 'Claude' })).toBe('claude')
  expect(providerOf({ provider: 'codex' })).toBe('codex')
})
