/** Was Akten liest, trägt in der Aufzeichnung der Leistung einen Namen (remote-control/538). */
import { expect, it } from 'vitest'
import { pullRequests } from '@src/shared/contract/pull-requests'
import { fakePage } from '@tests/fakes/connection'
import { root, settled, setUp } from './plugin-harness'

it('nennt das Lesen der Akten und das der Features', async () => {
  const { contributions, activate, route, names } = setUp()
  contributions.environmentOpened(root)
  activate()
  await settled()
  expect(names).toEqual(['pull-requests.features'])
  expect(await route.call(pullRequests.list, undefined, fakePage(1))).toHaveProperty('value')
  expect(names).toEqual(['pull-requests.features', 'pull-requests.records'])
})
