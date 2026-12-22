import { expect, it, vi } from 'vitest'
import { routeSandbox } from '@src/main/ipc/routes/sandbox'
import type { WindowConnection } from '@src/main/ports/connection'
import { absolutePath } from '@src/shared/brands'
import { sandbox } from '@src/shared/contract/sandbox'
import { DELETION_REFUSALS } from '@src/shared/sandbox/deletion'
import { KEEP_REFUSALS } from '@src/shared/sandbox/keeping'
import { SANDBOX_FAILURES } from '@src/shared/sandbox/model'
import { routeHarness } from '@tests/support/route-harness'

const page = { id: 'fenster', kind: 'window' } as unknown as WindowConnection
const path = absolutePath('/sandboxes/sandbox-abc234')
const orphan = absolutePath('/sandboxes/sandbox-abc235')

function routes(created: { path: typeof path } | { reason: (typeof SANDBOX_FAILURES)[number] }) {
  const openEnvironment = vi.fn(async () => {})
  const changesOf = vi.fn(async () => ({ commits: 1, stashes: 0, files: 2, worktrees: 0, total: 3 }))
  const orphans = {
    list: () => [{ path: orphan, name: 'Sandbox', createdAt: 1, notDeleted: false }],
    find: (asked: string) => (asked === orphan ? orphan : undefined),
    hasForeignWriter: vi.fn(async () => true),
    keep: vi.fn(async () => ({ kept: true as const, path, gaps: ['links' as const] })),
    remove: vi.fn(async () => ({ deleted: true as const, remainder: true }))
  }
  const sandboxes = { create: async () => created, changesOf, orphans, moving: () => ['Sandbox · A'] }
  const recentEnvironments = () => [
    { path, name: 'Sandbox', openedAt: 1, sandbox: true as const },
    { path: absolutePath('/projekt'), name: 'projekt', openedAt: 1 }
  ]
  const opener = { openEnvironment, recentEnvironments }
  const harness = routeHarness((router) => routeSandbox(router, sandboxes, opener))
  return { ...harness, openEnvironment, changesOf, orphans }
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

it('reicht verwaiste mit ihren Änderungen durch, auch ohne Eintrag in „Zuletzt geöffnet“', async () => {
  const { call, orphans, changesOf } = routes({ path })
  expect(await call(sandbox.orphans, undefined, page)).toEqual(orphans.list())
  expect(await call(sandbox.changes, orphan, page)).toMatchObject({ total: 3 })
  expect(changesOf).toHaveBeenCalledExactlyOnceWith(orphan)
  expect(await call(sandbox.foreignWriter, orphan, page)).toBe(true)
  expect(await call(sandbox.keepOrphan, orphan, page)).toEqual({ kept: true, path, gaps: ['links'] })
  expect(orphans.keep).toHaveBeenCalledExactlyOnceWith(orphan, page)
  expect(await call(sandbox.removeOrphan, orphan, page)).toEqual({ deleted: true })
})

it.each(KEEP_REFUSALS)('gibt beim Behalten den Grund %s weiter', async (reason) => {
  const { call, orphans } = routes({ path })
  orphans.keep.mockResolvedValueOnce({ reason } as never)
  expect(await call(sandbox.keepOrphan, orphan, page)).toEqual({ reason })
})

it.each(DELETION_REFUSALS)('gibt beim Löschen den Grund %s weiter', async (reason) => {
  const { call, orphans } = routes({ path })
  orphans.remove.mockResolvedValueOnce({ reason } as never)
  expect(await call(sandbox.removeOrphan, orphan, page)).toEqual({ reason })
})
