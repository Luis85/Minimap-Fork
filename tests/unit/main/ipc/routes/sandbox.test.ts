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
  const changesOf = vi.fn(async () => ({ commits: 1, stashes: 0, files: 2, worktrees: 0, total: 3 }))
  const sandboxes = { create: async () => created, changesOf, moving: () => ['Sandbox · A'] }
  const recentEnvironments = () => [
    { path, name: 'Sandbox', openedAt: 1, sandbox: true as const },
    { path: absolutePath('/projekt'), name: 'projekt', openedAt: 1 }
  ]
  const opener = { openEnvironment, recentEnvironments }
  const harness = routeHarness((router) => routeSandbox(router, sandboxes, opener))
  return { ...harness, openEnvironment, changesOf }
}

it('öffnet die neue Sandbox wie einen Ordner; nur aus dem Umschalter bleibt das Fenster offen', async () => {
  const { call, openEnvironment } = routes({ path })
  expect(await call(sandbox.create, undefined, page)).toEqual({ created: true })
  expect(openEnvironment).toHaveBeenLastCalledWith(path, page, { keepOrigin: false })
  expect(await call(sandbox.createBeside, undefined, page)).toEqual({ created: true })
  expect(openEnvironment).toHaveBeenLastCalledWith(path, page, { keepOrigin: true })
})

it('gibt die Änderungen einer Sandbox der Liste weiter und liest keinen anderen Ordner', async () => {
  const { call, changesOf } = routes({ path })
  expect(await call(sandbox.changes, path, page)).toMatchObject({ commits: 1, files: 2, total: 3 })
  for (const other of ['/projekt', '/fremd'])
    expect(await call(sandbox.changes, other, page)).toEqual({ reason: 'unknown' })
  expect(changesOf).toHaveBeenCalledExactlyOnceWith(path)
})

it('nennt einem Fenster, das erst währenddessen entsteht, was gerade umzieht', async () => {
  expect(await routes({ path }).call(sandbox.moving, undefined, page)).toEqual(['Sandbox · A'])
})

it.each(SANDBOX_FAILURES)('gibt den Grund %s weiter und öffnet nichts', async (reason) => {
  const { call, openEnvironment } = routes({ reason })
  expect(await call(sandbox.create, undefined, page)).toEqual({ reason })
  expect(openEnvironment).not.toHaveBeenCalled()
})
