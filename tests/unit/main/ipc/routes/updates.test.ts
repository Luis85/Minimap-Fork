import { expect, it, vi } from 'vitest'
import { updates as contract } from '@src/shared/contract/updates'
import { routeUpdates } from '@src/main/ipc/routes/updates'
import { fakePage } from '@tests/fakes/connection'
import { routeHarness } from '@tests/support/route-harness'

it('liefert Stand und Prüfergebnis über den Router und reicht den Neustart genau einmal weiter', async () => {
  const updates = {
    snapshot: () => ({ status: 'idle', checked: false }) as const,
    check: async () => ({ status: 'failed', manual: true, reason: 'offline' }) as const,
    restart: vi.fn(async () => 'asking' as const)
  }
  const route = routeHarness((router) => routeUpdates(router, { updates }))
  const page = fakePage(1)
  expect(await route.call(contract.state, undefined, page)).toEqual(updates.snapshot())
  expect(await route.call(contract.check, undefined, page)).toEqual(await updates.check())
  expect(await route.call(contract.restart, undefined, page)).toBe('asking')
  expect(updates.restart).toHaveBeenCalledOnce()
})
