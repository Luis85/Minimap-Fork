/**
 * Der MCP-Endpunkt im Zusammenbau (mcp-server/03): Einstellungen als Quelle von Port und „Mit der App starten“,
 * jeder Wechsel an alle Fenster, und als Schritt beim Beenden hält er die App nur an, solange er gebunden ist.
 */
import { describe, expect, it, vi } from 'vitest'
import { composeMcpEndpoint, createAppMcpEndpoint } from '@src/main/app/mcp-endpoint-parts'
import type { PtyPort, PtySpawnRequest } from '@src/main/ports/pty'
import type { AppFiles } from '@src/main/host'
import type { Logger } from '@src/main/ports/logger'
import type { Shutdown } from '@src/main/app/lifecycle'
import { mcpEndpoint as contract } from '@src/shared/contract/mcp-endpoint'
import { settingDefaults, type SettingKey, type SettingValues } from '@src/shared/settings'
import { fakeMcpHttpHost, memoryTokenFile } from '@tests/fakes/mcp-endpoint'
import { recordingEvents } from '@tests/fakes/event-sink'

function setup(values: Partial<SettingValues> = {}) {
  const http = fakeMcpHttpHost()
  const owned: Shutdown[] = []
  const broadcast = vi.fn()
  const events = recordingEvents()
  const stored = { ...settingDefaults(), ...values }
  const endpoint = createAppMcpEndpoint({
    host: { http, tokenFile: memoryTokenFile() },
    log: { info: vi.fn(), error: vi.fn() },
    settings: () => ({ get: <K extends SettingKey>(key: K) => stored[key] }),
    broadcast,
    events: () => events,
    own: (resource) => owned.push(resource)
  })
  return { endpoint, http, owned, broadcast, events }
}

describe('MCP-Endpunkt im Zusammenbau', () => {
  it('Vorgabe: Mit der App startet nichts', async () => {
    const { endpoint, http } = setup()
    await endpoint.startWithApp()
    expect(http.listens).toEqual([])
  })

  it('startet mit der App auf dem Port aus den Einstellungen, wenn „Mit der App starten“ an ist', async () => {
    const { endpoint, http } = setup({ mcpEndpointAutoStart: true, mcpEndpointPort: 50001 })
    await endpoint.startWithApp()
    expect(http.listens).toEqual([50001])
  })

  it('meldet jeden Wechsel allen Fenstern', async () => {
    const { endpoint, broadcast } = setup()
    await endpoint.start()
    expect(broadcast).toHaveBeenLastCalledWith(contract.stateChanged, { state: 'running', port: 47615 })
  })

  it('meldet einen erneuerten Token als Ereignis des Katalogs, ohne ihn mitzuschicken (architecture/135)', async () => {
    const { endpoint, broadcast, events } = setup()
    await endpoint.prepare()
    expect(await endpoint.renewToken()).toEqual({ ok: true })
    expect(events.events.map(({ name, payload }) => ({ name, payload }))).toEqual([
      { name: 'mcp-endpoint.token-renewed', payload: {} }
    ])
    expect(broadcast).not.toHaveBeenCalled()
  })

  it('meldet Änderungen der Überwachung gebündelt allen Fenstern, mit dem Bild', async () => {
    vi.useFakeTimers()
    try {
      const { endpoint, http, broadcast } = setup()
      await endpoint.start()
      http.handlers()!.sessionOpened?.({ session: 's', server: 'inbox', name: 'codex', version: '1' })
      http.handlers()!.sessionClosed?.({ session: 's', server: 'inbox', name: 'codex', version: '1' })
      await vi.advanceTimersByTimeAsync(1000)
      const sent = broadcast.mock.calls.filter(([entry]) => entry === contract.monitorChanged)
      expect(sent).toEqual([[contract.monitorChanged, endpoint.monitor()]])
    } finally {
      vi.useRealTimers()
    }
  })

  it('hält das Beenden nur an, solange er gebunden ist, und gibt dann den Port frei', async () => {
    const { endpoint, http, owned } = setup()
    const [step] = owned
    expect(step?.shutdown()).toBeUndefined()
    await endpoint.start()
    await step?.shutdown()
    expect(http.closes).toBe(1)
  })
})

describe('Endpunkt und PTY im Zusammenbau', () => {
  it('startet nach dem Zusammenbau mit der App und gibt jeder PTY Token und Port', async () => {
    const http = fakeMcpHttpHost()
    const spawned: PtySpawnRequest[] = []
    const rawPty = {
      spawn: (request: PtySpawnRequest) => void spawned.push(request),
      warmUp: () => {},
      waitsForExitsOnQuit: true,
      beginQuit: () => {},
      shutdown: () => {}
    } as unknown as PtyPort
    const stored = { ...settingDefaults(), mcpEndpointAutoStart: true, mcpEndpointPort: 50002 }
    const log = { info: vi.fn(), error: vi.fn(), warn: vi.fn(), debug: vi.fn() } satisfies Logger
    const { mcpEndpoint, pty } = composeMcpEndpoint(
      { pty: () => rawPty, mcpEndpoint: () => ({ http, tokenFile: memoryTokenFile('mm_' + 'Z'.repeat(43)) }) },
      { appFiles: {} as AppFiles, log, own: () => undefined },
      () => ({
        settings: { get: <K extends SettingKey>(key: K) => stored[key] },
        broadcast: vi.fn(),
        events: recordingEvents()
      })
    )
    expect(http.listens).toEqual([])
    await vi.waitFor(() => expect(mcpEndpoint.state()).toEqual({ state: 'running', port: 50002 }))
    pty.spawn({ file: 'sh', args: [], cwd: '/', env: { PATH: '/bin' }, cols: 80, rows: 24, tree: 'descendants' })
    expect(spawned[0]?.env).toEqual({
      PATH: '/bin',
      MINIMAP_MCP_TOKEN: 'mm_' + 'Z'.repeat(43),
      MINIMAP_MCP_PORT: '50002'
    })
  })
})
