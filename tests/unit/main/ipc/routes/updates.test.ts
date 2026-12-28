import { expect, it, vi } from 'vitest'
import { updates as contract } from '@src/shared/contract/updates'
import { routeUpdates } from '@src/main/ipc/routes/updates'
import { fakePage } from '@tests/fakes/connection'
import { routeHarness } from '@tests/support/route-harness'

it('liefert Stand und Prüfergebnis über den Router und reicht den Neustart genau einmal weiter', async () => {
  const updates = {
    displayState: async () => ({ status: 'idle', checked: false }) as const,
    check: async () => ({ status: 'failed', manual: true, reason: 'offline' }) as const,
    restart: vi.fn(async () => {})
  }
  const route = routeHarness((router) => routeUpdates(router, { updates }))
  const page = fakePage(1)
  expect(await route.call(contract.state, undefined, page)).toEqual(await updates.displayState())
  expect(await route.call(contract.check, undefined, page)).toEqual(await updates.check())
  await route.call(contract.restart, undefined, page)
  expect(updates.restart).toHaveBeenCalledOnce()
})
