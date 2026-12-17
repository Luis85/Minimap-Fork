/** Die Liste der Nutzer-Erweiterungen für das Fenster (erweiterungen/10): Nutzerdaten und der Ordner des Fensters. */
import { expect, it, vi } from 'vitest'
import { absolutePath, type AbsolutePath } from '@src/shared/brands'
import { userExtensions } from '@src/shared/contract/user-extensions'
import type { WindowConnection as Page } from '@src/main/ports/connection'
import { routeUserExtensions } from '@src/main/ipc/routes/user-extensions'
import { routeHarness } from '@tests/support/route-harness'
import { fakePage } from '@tests/fakes/connection'

const root = absolutePath('/projekte/minimap')
const inFolder = fakePage(1)
const onStartPage = fakePage(2)

it('liest mit dem Ordner des Fensters; auf der Startseite nur die Nutzerdaten', async () => {
  const list = vi.fn(async (environment?: AbsolutePath) => [
    { id: 'zaehler', place: 'user' as const, state: { kind: 'ready' as const } },
    ...(environment ? [{ id: 'team', place: 'folder' as const, state: { kind: 'untrusted' as const } }] : [])
  ])
  const registry = { environmentOf: (page: Page) => (page === inFolder ? { path: root, name: 'minimap' } : null) }
  const harness = routeHarness<Page>((router) =>
    routeUserExtensions(router, { list, trust: vi.fn(), revokeTrust: vi.fn() }, registry)
  )
  expect((await harness.call(userExtensions.list, undefined, inFolder)).map(({ id }) => id)).toEqual([
    'zaehler',
    'team'
  ])
  expect(list).toHaveBeenLastCalledWith(root)
  expect((await harness.call(userExtensions.list, undefined, onStartPage)).map(({ id }) => id)).toEqual(['zaehler'])
  expect(list).toHaveBeenLastCalledWith(undefined)
})

it('Vertrauen und Zurücknehmen gelten dem Ordner des Fensters; auf der Startseite gibt es keinen (erweiterungen/11)', async () => {
  const trust = vi.fn(() => ({ saved: true as const }))
  const revokeTrust = vi.fn(() => ({ saved: true as const }))
  const registry = { environmentOf: (page: Page) => (page === inFolder ? { path: root, name: 'minimap' } : null) }
  const harness = routeHarness<Page>((router) =>
    routeUserExtensions(router, { list: async () => [], trust, revokeTrust }, registry)
  )
  const hashes = { team: 'a'.repeat(64) }
  expect(await harness.call(userExtensions.trust, { hashes }, inFolder)).toEqual({ saved: true })
  expect(trust).toHaveBeenCalledWith(root, hashes)
  expect(await harness.call(userExtensions.revokeTrust, undefined, inFolder)).toEqual({ saved: true })
  expect(revokeTrust).toHaveBeenCalledWith(root)
  expect(await harness.call(userExtensions.trust, { hashes }, onStartPage)).toEqual({ reason: 'no-folder' })
  expect(await harness.call(userExtensions.revokeTrust, undefined, onStartPage)).toEqual({ reason: 'no-folder' })
  expect(trust).toHaveBeenCalledTimes(1)
})
