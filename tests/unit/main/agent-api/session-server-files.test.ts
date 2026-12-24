/**
 * Der Server `minimap` für Sessions aus `claude --bg` (agenten-zugriff/27, vorher Q96, R1 und R5 für
 * `minimap-interactions`): Eine Session behält den Pfad aus `--mcp-config` in ihren Startoptionen. Die Datei darf nie
 * verschwinden, solange eine Session sie nennen könnte, auch nach einem unklaren Start; vor jedem Wecken steht darin
 * ein neues Token oder kein Server.
 */
import { describe, expect, it, vi } from 'vitest'
import { createSessionServerFiles, createSessionTokens, sessionVariables } from '@src/main/agent-api'
import { profileDocument, succeedingDocument } from '@src/main/adapters/app-data/profile-document'
import { APP_FILES, type AppFile } from '@src/main/ports/app-data'
import { AGENT_TOKEN_VARIABLE } from '@src/shared/agent-api/caller-tokens'
import { AGENT_DOOR_VARIABLE } from '@src/shared/agent-api/server-identity'
import { absolutePath as at } from '@src/shared/brands'
import { memoryAppData } from '@tests/fakes/app-data'
import { fakeLocalToolHost } from '@tests/fakes/local-tool-host'
import { sid } from '@tests/fakes/session-id'

const P = at('/projekt')
const A = sid('11111111-1111-4111-8111-111111111111')
const B = sid('22222222-2222-4222-8222-222222222222')
const NO_SERVER = { mcpServers: {} }
const server = { command: '/opt/minimap', args: ['--minimap-mcp-server=minimap'] }

function world({ files = {} as Record<string, unknown>, host = fakeLocalToolHost() } = {}) {
  const state = { on: true, door: 'tuer-1' as string | undefined, environment: P as typeof P | undefined }
  const memory = memoryAppData(files)
  const tokens = createSessionTokens()
  const issue = sessionVariables(tokens, () => state.environment)
  const log = { error: vi.fn() }
  const made = createSessionServerFiles({
    ...{ server, files: host, log },
    on: () => state.on,
    tokenOf(session) {
      const issued = issue(session)
      const door = state.door === undefined ? {} : { [AGENT_DOOR_VARIABLE]: state.door }
      return issued && { ...issued, variables: { ...door, ...issued.variables } }
    },
    stored: succeedingDocument(memory.appData, APP_FILES.sessionServerFiles, APP_FILES.interactionSessions)
  })
  const contentOf = (key: string) => JSON.parse(host.configs.get(key) ?? 'null')
  const tokenIn = (key: string): string => contentOf(key).mcpServers.minimap.env[AGENT_TOKEN_VARIABLE]
  const keyOf = () => [...host.configs.keys()].find((key) => key.startsWith('session-'))!
  async function bound(session = A) {
    const started = (await made.start(P))!
    started.bind(session)
    return keyOf()
  }
  return { state, memory, tokens, log, host, made, contentOf, tokenIn, keyOf, bound }
}

describe('Start', () => {
  it('eine Datei nur mit minimap, Token und Tür; gebunden gehört das Token der Session', async () => {
    const { made, contentOf, tokenIn, keyOf, tokens } = world()
    const started = await made.start(P)
    const key = keyOf()
    expect(started?.config).toContain(key)
    const env = { MINIMAP_AGENT_DOOR: 'tuer-1', MINIMAP_AGENT_TOKEN: expect.stringMatching(/^mma_/) }
    expect(contentOf(key)).toEqual({ mcpServers: { minimap: { type: 'stdio', ...server, env } } })
    started!.bind(A)
    expect(tokens.recognize(tokenIn(key))).toMatchObject({ environment: P, sessionId: A, run: { provider: 'claude' } })
  })

  it.each([
    ['Schalter aus', { on: false }],
    ['Ordner in keiner Umgebung', { environment: undefined }],
    ['ohne lokale Tür', { door: undefined }]
  ])('%s: keine Datei und kein gültiges Token', async (_name, change) => {
    const { made, state, host, tokens } = world()
    Object.assign(state, change)
    expect(await made.start(P)).toBeUndefined()
    expect(host.configs.size).toBe(0)
    expect(tokens.runs()).toEqual([])
  })

  it('lässt sich die Datei nicht schreiben, geht der Start ohne Server und das Token endet', async () => {
    const host = fakeLocalToolHost()
    host.writeConfig = async () => ({ reason: 'failed' }) as never
    const { made, tokens, log } = world({ host })
    expect(await made.start(P)).toBeUndefined()
    expect(tokens.runs()).toEqual([])
    expect(log.error).toHaveBeenCalledOnce()
  })

  it('ein abgebrochener Start lässt die Datei stehen, aber ohne Server, und beendet das Token (R1)', async () => {
    const { made, host, contentOf, tokenIn, keyOf, tokens } = world()
    const started = await made.start(P)
    const key = keyOf()
    const token = tokenIn(key)
    started!.cancel()
    await vi.waitFor(() => expect(contentOf(key)).toEqual(NO_SERVER))
    expect(host.removed).not.toContain(key)
    expect(tokens.ended(token)).toBe(true)
  })

  it('räumt die Dateien je Lauf früherer Fassungen weg, nie die einer Session', async () => {
    const host = fakeLocalToolHost()
    host.configs.set('interactions-1', '{}').set('session-alt', '{}')
    await world({ host }).made.start(P)
    expect(host.removed).toEqual(['interactions-1'])
  })
})

describe('Wecken', () => {
  it('derselbe Pfad mit neuem Token; das alte gilt nicht mehr', async () => {
    const { made, bound, tokenIn, tokens, host } = world()
    const key = await bound()
    const first = tokenIn(key)
    await made.wake(A)
    expect(tokenIn(key)).not.toBe(first)
    expect(tokens.ended(first)).toBe(true)
    expect(tokens.recognize(tokenIn(key))).toMatchObject({ sessionId: A })
    expect(host.configs.size).toBe(1)
  })

  it('Agenten-API inzwischen aus: dieselbe Datei ohne Server, kein altes Token bleibt gültig', async () => {
    const { made, state, bound, contentOf, tokenIn, tokens } = world()
    const key = await bound()
    const first = tokenIn(key)
    state.on = false
    await made.wake(A)
    expect(contentOf(key)).toEqual(NO_SERVER)
    expect(tokens.ended(first)).toBe(true)
  })

  it('eine gelöschte Datei entsteht neu, auch ohne Server, damit das Fortsetzen nicht scheitert', async () => {
    const { made, state, host, bound, contentOf } = world()
    const key = await bound()
    host.configs.delete(key)
    await made.wake(A)
    expect(contentOf(key).mcpServers).toHaveProperty('minimap')
    host.configs.delete(key)
    state.on = false
    await made.wake(A)
    expect(contentOf(key)).toEqual(NO_SERVER)
  })

  it('eine Session ohne Datei bleibt unberührt', async () => {
    const { made, host, bound } = world()
    await bound()
    const writeConfig = vi.spyOn(host, 'writeConfig')
    await made.wake(B)
    expect(writeConfig).not.toHaveBeenCalled()
  })

  it('weiß nach einem Neustart der App noch, welche Datei zu welcher Session gehört', async () => {
    const first = world()
    const key = await first.bound()
    const again = world({ files: Object.fromEntries(first.memory.files), host: first.host })
    await again.made.wake(A)
    expect(again.tokens.recognize(again.tokenIn(key))).toMatchObject({ sessionId: A })
  })
})

describe('Sessions mit einer Datei von minimap-interactions (agenten-zugriff/28)', () => {
  const former = { [APP_FILES.interactionSessions]: { [A]: { key: 'session-alt-1', cwd: '/projekt' } } }
  const oldHost = () => {
    const host = fakeLocalToolHost()
    host.configs.set('session-alt-1', JSON.stringify({ mcpServers: { 'minimap-interactions': { command: 'alt' } } }))
    return host
  }

  it('das nächste Wecken schreibt minimap unter demselben Pfad, ohne den alten Eintrag', async () => {
    const { made, contentOf, host, tokens, tokenIn } = world({ files: former, host: oldHost() })
    await made.wake(A)
    expect(Object.keys(contentOf('session-alt-1').mcpServers)).toEqual(['minimap'])
    expect([...host.configs.keys()]).toEqual(['session-alt-1'])
    expect(tokens.recognize(tokenIn('session-alt-1'))).toMatchObject({ sessionId: A, environment: P })
  })

  it('ohne Agenten-API steht danach kein Server darin', async () => {
    const { made, state, contentOf } = world({ files: former, host: oldHost() })
    state.on = false
    await made.wake(A)
    expect(contentOf('session-alt-1')).toEqual(NO_SERVER)
  })

  it('ein neuer Start übernimmt die früheren Einträge in die neue Datei; die alte bleibt, wie sie ist', async () => {
    const { bound, memory } = world({ files: former, host: oldHost() })
    await bound(B)
    const kept = memory.files.get(APP_FILES.sessionServerFiles) as Record<string, unknown>
    expect(Object.keys(kept).sort()).toEqual([A, B])
    expect(memory.files.get(APP_FILES.interactionSessions)).toEqual(former[APP_FILES.interactionSessions])
  })
})

it('gibt es die neue Datei schon, zählt die frühere nicht mehr', () => {
  const { appData } = memoryAppData({
    [APP_FILES.sessionServerFiles]: { neu: 1 },
    [APP_FILES.interactionSessions]: { alt: 1 }
  })
  const document = succeedingDocument(appData, APP_FILES.sessionServerFiles, APP_FILES.interactionSessions)
  expect(document.read()).toEqual({ ok: true, value: { neu: 1 } })
  document.update((now) => ({ ...(now as object), mehr: 1 }))
  expect(profileDocument(appData, APP_FILES.sessionServerFiles).read()).toEqual({
    ok: true,
    value: { neu: 1, mehr: 1 }
  })
})

it('eine unlesbare frühere Datei verschwindet nicht hinter der neuen: Das erste Schreiben scheitert mit dem Grund', () => {
  const { appData, files } = memoryAppData({ [APP_FILES.interactionSessions]: { alt: 1 } })
  const read = (file: AppFile) =>
    file === APP_FILES.interactionSessions ? ({ ok: false, reason: 'io' } as const) : appData.read(file)
  const document = succeedingDocument({ ...appData, read }, APP_FILES.sessionServerFiles, APP_FILES.interactionSessions)
  expect(document.read()).toEqual({ ok: false, reason: 'io' })
  expect(document.update(() => ({ neu: 1 }))).toEqual({ ok: false, reason: 'io' })
  expect(files.has(APP_FILES.sessionServerFiles)).toBe(false)
})
