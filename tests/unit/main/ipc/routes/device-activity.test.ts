import { expect, it, vi } from 'vitest'
import { createAgentApiGate } from '@src/main/agent-api'
import { deviceHandlers } from '@src/main/agent-api/devices/handlers'
import { routeNative } from '@src/main/ipc/routes/native'
import { createConnectionScopes } from '@src/main/page/connection-scope'
import type { WindowConnection } from '@src/main/ports/connection'
import { native } from '@src/shared/contract/native'
import { DEVICE_OPERATIONS } from '@tests/support/device-stock'
import { routeHarness } from '@tests/support/route-harness'
import { nativeComputer, page } from '../../remote-control/native-computer'

it('liest auf der Startseite die Geräteaktivität über das Tor, auch bei ausgeschaltetem Server', async () => {
  const { sessions, registry, sources } = nativeComputer()
  const { scopeOf } = createConnectionScopes(vi.fn())
  const id = crypto.randomUUID()
  const actions = [{ at: 123, session: crypto.randomUUID(), operation: 'sessions.send' as const, result: 'expired' }]
  const read = vi
    .fn<import('@src/main/ports/device-journal').DeviceJournal['read']>()
    .mockResolvedValueOnce({ seen: 123, unavailable: true, actions })
    .mockResolvedValue({ seen: 123 })
  const { forWindow: gate } = createAgentApiGate({
    operations: DEVICE_OPERATIONS,
    handlers: deviceHandlers({ deviceJournal: { read } }),
    access: { check: vi.fn(), peek: vi.fn(), onChange: () => ({ dispose() {} }) }
  })
  const { call } = routeHarness<WindowConnection>((router) =>
    routeNative(router, sessions, registry, scopeOf, undefined, undefined, undefined, undefined, {
      ...sources,
      operations: { gate, registry, scopeOf }
    })
  )
  expect(await call(native.deviceActivity, { id }, page(0))).toEqual({
    ok: true,
    value: { seen: 123, unavailable: true, actions }
  })
  expect(await call(native.deviceActivity, { id }, page(0))).toEqual({ ok: true, value: { seen: 123 } })
  expect(read).toHaveBeenCalledWith(id)
})
