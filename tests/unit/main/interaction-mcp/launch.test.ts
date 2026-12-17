/**
 * Aktivierung und Vorbereitung eines Laufs (agent-driven-interactions/02, Q75):
 * aus ohne Eintrag, nur die ausdrücklich aktivierte Umgebung bekommt den
 * Server, nie ein ausgeliefertes Paket ohne MCP-Prozess; Token je Lauf in einer
 * eigenen Datei, die mit dem Ende des Laufs verschwindet.
 */
import { describe, expect, it, vi } from 'vitest'
import { APP_FILES } from '@src/main/ports/app-data'
import { INTERACTIONS_SERVER, INTERACTIONS_TOKEN_VARIABLE } from '@src/shared/interactions/mcp'
import {
  createBookController,
  createInteractionGateway,
  createInteractionLaunch,
  createInteractionSettings
} from '@src/main/interaction-mcp'
import { memoryAppData } from '../../../fakes/app-data'
import { fakeStudioToolHost } from '../../../fakes/studio-tool-host'
import { sid } from '../../../fakes/session-id'

const sessionId = sid('11111111-1111-4111-8111-111111111111')

describe('Aktivierung je Umgebung', () => {
  it('ist ohne Eintrag aus, gilt nur für die aktivierte Umgebung und lässt ungültige Einträge aus', () => {
    const { appData, files } = memoryAppData({ [APP_FILES.interactionSettings]: { '/kaputt': { enabled: 'ja' } } })
    const settings = createInteractionSettings(appData, { error: vi.fn() }, 'posix')
    expect(settings.enabled('/test')).toBe(false)
    settings.setEnabled('/test', true)
    expect(settings.enabled('/test')).toBe(true)
    expect(settings.enabled('/test/unter')).toBe(false)
    expect(settings.enabled('/anders')).toBe(false)
    expect(settings.enabled('/kaputt')).toBe(false)
    settings.setEnabled('/test', false)
    expect(settings.enabled('/test')).toBe(false)
    expect(files.get(APP_FILES.interactionSettings)).toEqual({ '/kaputt': { enabled: 'ja' } })
  })
})

function launchWith(enabled: boolean, server = true) {
  const host = fakeStudioToolHost()
  if (!server) host.server = undefined
  let tokens = 0
  const gateway = createInteractionGateway({
    now: () => 0,
    token: () => `token-${++tokens}`,
    platform: 'posix',
    controller: createBookController({ now: () => 0, newId: vi.fn(), newEventId: vi.fn() })
  })
  const listen = vi.spyOn(host, 'listen')
  const launch = createInteractionLaunch({ enabled: () => enabled, host, gateway, principal: 'claude' })
  return { host, launch, listen }
}

describe('Vorbereitung eines Laufs', () => {
  const run = { cwd: '/test', sessionId, runId: 'Lauf_1' }

  it('nicht aktiviert: kein Server, keine Pipe, keine Datei', async () => {
    const { host, launch, listen } = launchWith(false)
    expect(await launch.prepare(run)).toBeUndefined()
    expect(listen).not.toHaveBeenCalled()
    expect(host.configs.size).toBe(0)
  })

  it('ausgeliefertes Paket ohne MCP-Prozess: aus, auch wenn aktiviert', async () => {
    const { host, launch, listen } = launchWith(true, false)
    expect(await launch.prepare(run)).toBeUndefined()
    expect(listen).not.toHaveBeenCalled()
    expect(host.configs.size).toBe(0)
  })

  it('aktiviert: genau dieser Server mit eigenem Token und eigener Datei je Lauf, auch bei gleicher Lauf-ID; nach dem Lauf entzogen und gelöscht', async () => {
    const { host, launch, listen } = launchWith(true)
    const first = await launch.prepare(run)
    const second = await launch.prepare({ ...run, runId: 'Lauf_1' })
    expect(first?.configPath).toBe('/daten/studio-tool/interactions-g1.json')
    expect(listen).toHaveBeenCalledOnce()
    const config = JSON.parse(host.configs.get('interactions-g1')!) as {
      mcpServers: Record<string, { env: Record<string, string> }>
    }
    expect(Object.keys(config.mcpServers)).toEqual([INTERACTIONS_SERVER])
    const token = config.mcpServers[INTERACTIONS_SERVER]!.env[INTERACTIONS_TOKEN_VARIABLE]
    expect(token).toBe('token-1')
    const pipe = host.connect()
    await first?.release()
    expect(host.configs.has('interactions-g1')).toBe(false)
    expect(host.configs.has('interactions-g2')).toBe(true)
    const redeemed = await pipe.send({ id: 1, op: 'redeem', token, pid: 1, ppid: 2, cwd: '/test' })
    expect(redeemed).toEqual({ id: 1, reason: 'unauthorized' })
    await second?.release()
    launch.dispose()
  })
})
