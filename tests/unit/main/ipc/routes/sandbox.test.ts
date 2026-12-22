import { expect, it, vi } from 'vitest'
import { routeSandbox } from '@src/main/ipc/routes/sandbox'
import type { WindowConnection } from '@src/main/ports/connection'
import { absolutePath } from '@src/shared/brands'
import { sandbox } from '@src/shared/contract/sandbox'
import { SANDBOX_FAILURES } from '@src/shared/sandbox/model'
import { routeHarness } from '@tests/support/route-harness'

const page = { id: 'fenster', kind: 'window' } as unknown as WindowConnection
const path = absolutePath('/sandboxes/sandbox-abc234')

function routes(created: { path: typeof path } | { reason: (typeof SANDBOX_FAILURES)[number] }) {
  const openEnvironment = vi.fn(async () => {})
  const harness = routeHarness((router) => routeSandbox(router, { create: async () => created }, { openEnvironment }))
  return { ...harness, openEnvironment }
}

it('öffnet die neue Sandbox wie einen Ordner; nur aus dem Umschalter bleibt das Fenster offen', async () => {
  const { call, openEnvironment } = routes({ path })
  expect(await call(sandbox.create, undefined, page)).toEqual({ created: true })
  expect(openEnvironment).toHaveBeenLastCalledWith(path, page, { keepOrigin: false })
  expect(await call(sandbox.createBeside, undefined, page)).toEqual({ created: true })
  expect(openEnvironment).toHaveBeenLastCalledWith(path, page, { keepOrigin: true })
})

it.each(SANDBOX_FAILURES)('gibt den Grund %s weiter und öffnet nichts', async (reason) => {
  const { call, openEnvironment } = routes({ reason })
  expect(await call(sandbox.create, undefined, page)).toEqual({ reason })
  expect(openEnvironment).not.toHaveBeenCalled()
})
