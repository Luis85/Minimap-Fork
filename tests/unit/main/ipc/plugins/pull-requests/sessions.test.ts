// Die Fähigkeit `pull-request-sessions`: was sie über bekannte Pull Requests nennt (remote-control/238).
import { expect, it } from 'vitest'
import { pullRequestSessions } from '@src/main/ipc/plugins/pull-requests/sessions'
import { newRecord } from '@src/main/pull-requests/records'
import { absolutePath } from '@src/shared/brands'

it('nennt einen Pull Request ohne Branch, ohne einen zu erfinden', async () => {
  const text = { title: 'Neu', description: '', branch: 'neu', base: 'main', tickets: [], contextId: '' }
  const record = { ...newRecord('pr-neu', text), branch: null }
  const service = { list: async () => ({ value: { revision: 'r', items: [record], problems: [] } }) }
  const offer = pullRequestSessions(service as unknown as Parameters<typeof pullRequestSessions>[0])
  expect(await offer.known({ root: absolutePath('/shop') })).toEqual({
    value: [{ id: 'pr-neu', title: 'Neu', state: 'open', sessions: [] }]
  })
})

it.each([
  ['busy', 'busy'],
  ['stale', 'busy'],
  ['conflict', 'conflict'],
  ['missing', 'missing'],
  ['invalid', 'unavailable']
])('sagt beim Verknüpfen, woran es lag: %s als %s (264)', async (reason, told) => {
  const refused = async () => ({ reason })
  const service = { list: refused, change: refused } as unknown as Parameters<typeof pullRequestSessions>[0]
  const offer = pullRequestSessions(service, async () => undefined)
  const pull = { root: absolutePath('/shop'), id: 'pr-neu' }
  expect(await offer.link({ ...pull, session: 's1' })).toEqual({ reason: told })
  expect(await offer.unlink({ ...pull, sessions: ['s1'] })).toEqual({ reason: told })
})
