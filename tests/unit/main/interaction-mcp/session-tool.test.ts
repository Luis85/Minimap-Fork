/**
 * Dateien für Sessions aus `claude --bg` mit `minimap-interactions` (Q96): Eine Session behält den Pfad aus
 * `--mcp-config` in ihren Startoptionen. Die Datei darf darum nie verschwinden, solange eine Session sie nennen könnte,
 * auch nach einem unklaren Start; sonst endet die Session beim Wecken.
 */
import { describe, expect, it, vi } from 'vitest'
import { absolutePath as at } from '@src/shared/brands'
import { createBookController, createInteractionGateway, createInteractionLaunch } from '@src/main/interaction-mcp'
import { memoryAppData } from '../../../fakes/app-data'
import { fakeLocalToolHost } from '../../../fakes/local-tool-host'
import { sessionA } from './harness'

const NO_SERVER = { mcpServers: {} }

function world(enabled = true) {
  const host = fakeLocalToolHost()
  const gateway = createInteractionGateway({
    now: () => 0,
    token: () => 'token-1',
    platform: 'posix',
    canonical: async (path: string) => path,
    controller: createBookController({ now: () => 0, newId: vi.fn(), newEventId: vi.fn() })
  })
  const revoke = vi.spyOn(gateway, 'revoke')
  const { appData } = memoryAppData()
  const launch = createInteractionLaunch({
    environmentOf: () => at('/projekt'),
    enabled: () => enabled,
    host,
    gateway,
    principal: 'claude',
    appData,
    log: { error: vi.fn() }
  })
  const keyOf = () => [...host.configs.keys()].find((key) => key.startsWith('session-'))!
  const contentOf = (key: string) => JSON.parse(host.configs.get(key) ?? 'null') as unknown
  return { host, gateway, revoke, appData, launch, keyOf, contentOf }
}

describe('Abbruch eines Starts (R1)', () => {
  it('lässt die Datei stehen, aber ohne Server, und widerruft den Grant', async () => {
    const { host, revoke, launch, keyOf, contentOf } = world()
    const started = await launch.sessions.start(at('/projekt'))
    expect(started).toBeDefined()
    const key = keyOf()
    started!.cancel()
    await vi.waitFor(() => expect(contentOf(key)).toEqual(NO_SERVER))
    expect(host.removed).not.toContain(key)
    expect(revoke).toHaveBeenCalledOnce()
    launch.dispose()
  })
})
