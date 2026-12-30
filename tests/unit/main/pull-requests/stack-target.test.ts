/** Der Ziel-Branch fürs Backlog am Handy (remote-control/319): Bei Abweichung gilt die Plattform, `base` bleibt wie in der Akte. */
import { expect, it } from 'vitest'
import { jsonPullRequests } from '@src/main/adapters/app-data/pull-request-profile'
import { newRecord } from '@src/main/pull-requests/records'
import { combine, loadState } from '@src/main/pull-requests/state'
import { glanceOf, viewOf } from '@src/main/pull-requests/view'
import { messagesFor } from '@src/shared/i18n'
import type { PrPlatform } from '@src/shared/pr-platform'
import { defaultConfig } from '@src/shared/workflow/config'
import { memoryAppData } from '@tests/fakes/app-data'

const config = defaultConfig(messagesFor('de').workflow.defaultColumns, '', '', '')
const platform: PrPlatform = {
  ...{ kind: 'github', number: 1, url: 'https://github.com/x/y/pull/1', author: 'kim', repository: 'x/y' },
  ...{ draft: false, head: 'h', labels: [] }
}
const input = { title: 'CSV', description: '', branch: 'csv', base: 'main', tickets: [], contextId: '' }
const local = { ...newRecord('csv', input), platform }

/** Was das Handy sieht, wenn der letzte Abgleich dieses Ziel nannte. */
function shown(base: string, fields: Partial<PrPlatform> = {}) {
  const state = loadState(jsonPullRequests(memoryAppData().appData), 'p')!
  state.remote = [{ ...local, id: 'fern', local: false, base, platform: { ...platform, ...fields } }]
  const [pr] = combine(state, [local])
  return { pr: pr!, glance: glanceOf(pr!, [], config) }
}

it('nennt Quelle und Ziel, bei Abweichung das der Plattform', () => {
  const { pr, glance } = shown('umbau')
  expect(glance).toMatchObject({ branch: 'csv', base: 'umbau' })
  expect(viewOf(pr, [], config, { reason: 'offline' }).base).toBe('umbau')
  expect(pr.base).toBe('main')
})

it('folgt einem neuen Ziel mit dem nächsten Abgleich', () => {
  expect(shown('umbau').glance.base).toBe('umbau')
  expect(shown('main').glance.base).toBe('main')
  expect(shown('main').pr).not.toHaveProperty('target')
})

it('nennt den Branch eines Forks nicht: Er kann heißen wie einer von hier', () => {
  expect(shown('main', { fork: true }).glance).not.toHaveProperty('branch')
})
