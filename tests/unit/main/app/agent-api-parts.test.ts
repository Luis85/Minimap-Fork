/**
 * Die Agenten-API im Zusammenbau (agenten-zugriff/14): Der Schalter `mcpServerMinimap` hängt den Server `minimap`
 * unter `/mcp/minimap` ein und aus wie die anderen Server. Ohne Erkennung der Aufrufer
 * (Ticket 15) erkennt `nobodyCalls` niemanden. Die Überwachung führt den Grund.
 */
import { describe, expect, it, vi } from 'vitest'
import { composeAgentApi, gateWhileOn, minimapSwitch, nobodyCalls } from '@src/main/app/agent-api-parts'
import { callerScope, createContributedOperations, type AgentApiGate } from '@src/main/agent-api'
import { createMcpEndpoint } from '@src/main/mcp-endpoint'
import type { McpHttpRequest } from '@src/main/ports/mcp-endpoint'
import { AGENT_API_VERSION } from '@src/shared/agent-api/define-operation'
import type { SettingKey } from '@src/shared/settings'
import { holds } from '@src/shared/util/async-iterable'
import { fakeMcpHttpHost, memoryTokenFile } from '@tests/fakes/mcp-endpoint'
import { noServices } from '@tests/fakes/agent-board'
import { windowlessCore } from '@tests/fakes/core-status'
import { noEcsModel } from '@tests/fakes/ecs-model'
import { look } from '@tests/support/operation-probe'
import { follow, ownAgent } from '@tests/support/agent-api-example'
import { counterStream } from '@tests/fakes/agent-stream'
import { absolutePath } from '@src/shared/brands'
import { noShow, noViews } from '@tests/fakes/views'
import { noProposals } from '@tests/fakes/autopilot-proposals'
import { noChats } from '@tests/fakes/own-chat'
import { fakeWindowCapture } from '@tests/fakes/window-capture'

vi.mock('@src/shared/plugins/contracts', async (original) => {
  const { corePluginsWithContract } = await original<typeof import('@src/shared/plugins/contracts')>()
  const { operationProbe } = await import('@tests/support/operation-probe')
  return { corePluginsWithContract: [...corePluginsWithContract, operationProbe] }
})
vi.mock('@src/shared/plugins', async (original) => {
  const { corePlugins } = await original<typeof import('@src/shared/plugins')>()
  const { operationProbe } = await import('@tests/support/operation-probe')
  return { corePlugins: [...corePlugins, operationProbe] }
})

const VALID = 'mm_' + 'Q'.repeat(43)

const request: McpHttpRequest = {
  method: 'POST',
  path: '/mcp/minimap',
  host: '127.0.0.1:47615',
  origin: undefined,
  authorization: `Bearer ${VALID}`
}

async function setup(on = true, more: Partial<Parameters<typeof composeAgentApi>[0]> = {}) {
  const http = fakeMcpHttpHost()
  const endpoint = createMcpEndpoint({
    http,
    tokenFile: memoryTokenFile(VALID),
    log: { info: vi.fn(), error: vi.fn() },
    port: () => 47615,
    autoStart: () => false
  })
  let value = on
  const listeners = new Set<(key: SettingKey) => void>()
  const settings = {
    get: (() => value) as never,
    onSet(listener: (key: SettingKey) => void) {
      listeners.add(listener)
      return () => void listeners.delete(listener)
    }
  }
  const set = (next: boolean) => {
    value = next
    for (const listener of listeners) listener('mcpServerMinimap')
  }
  const check = vi.fn(() => ({ ok: true, level: 'view' }) as const)
  const api = composeAgentApi({
    endpoint,
    settings,
    access: { check, peek: check, onChange: () => ({ dispose() {} }) },
    callerOf: nobodyCalls,
    views: noViews,
    ecsModel: noEcsModel,
    core: windowlessCore(),
    services: noServices,
    boardRoot: async () => '.scratch',
    show: noShow,
    autopilots: noProposals,
    chats: noChats,
    events: undefined,
    capture: fakeWindowCapture().capture,
    ...more
  })
  await endpoint.start()
  const admit = () => http.handlers()!.admit(request)
  return { api, endpoint, http, set, admit, check, settings }
}

describe('Schalter des Servers minimap am MCP-Endpunkt (agenten-zugriff/14)', () => {
  it('an ab Werk: /mcp/minimap ist eingehängt, mit den Werkzeugen des Katalogs', async () => {
    const { admit, endpoint } = await setup()
    expect(admit()).toMatchObject({ server: 'minimap' })
    expect(endpoint.monitor().servers.minimap).toMatchObject({
      mounted: true,
      tools: [
        'view_windows',
        'view_show',
        'view_capture',
        'open_view',
        'open_file',
        'open_session',
        'open_ticket',
        'go_back',
        'view_highlight',
        'ecs_list',
        'ecs_inspect',
        'ecs_edit',
        'ecs_simulate',
        'ecs_explain',
        'ecs_replay',
        'autopilots_events',
        'autopilots_list',
        'autopilots_propose',
        'autopilots_withdraw',
        // Ohne `chat_rename`: Das sehen nur eigene Läufe.
        'core_status',
        'search-catalog',
        'call-operation'
      ]
    })
  })

  it('aus: server-disabled, offene Verbindungen enden; an wieder eingehängt; der Abbau hängt aus', async () => {
    const { admit, set, http, api } = await setup()
    set(false)
    await Promise.resolve()
    expect(admit()).toEqual({ reason: 'server-disabled' })
    expect(http.disconnects).toEqual(['minimap'])
    set(true)
    expect(admit()).toMatchObject({ server: 'minimap' })
    api.dispose()
    expect(admit()).toEqual({ reason: 'server-disabled' })
    expect((await setup(false)).admit()).toEqual({ reason: 'server-disabled' })
  })

  it('ohne Erkennung antwortet view_show no-caller, ein unbekanntes Werkzeug unknown-operation, ohne Frage nach dem Zugriff', async () => {
    const { admit, endpoint, check, api } = await setup()
    const admitted = admit()
    if ('reason' in admitted) throw new Error(admitted.reason)
    const client = { session: 's', server: 'minimap' as const, name: 'codex', version: '1' }
    const reply = await admitted.handler.call({ tool: 'view_show', arguments: {}, client, folder: '/u' })
    expect(reply).toMatchObject({ isError: true, structured: { apiVersion: AGENT_API_VERSION, reason: 'no-caller' } })
    const unknown = await admitted.handler.call({ tool: 'view_nope', arguments: {}, client, folder: '/u' })
    expect(unknown).toMatchObject({
      isError: true,
      structured: { apiVersion: AGENT_API_VERSION, reason: 'unknown-operation' }
    })
    await expect(api.gate.answer({ operation: 'x.y', caller: { reason: 'no-caller' }, input: {} })).resolves.toEqual({
      reason: 'unknown-operation'
    })
    expect(nobodyCalls({ client, folder: '/u' })).toEqual({ reason: 'no-caller' })
    expect(check).not.toHaveBeenCalled()
    expect(endpoint.monitor().servers.minimap.calls.map(({ outcome }) => outcome)).toEqual([
      'unknown-operation',
      'no-caller'
    ])
  })

  it('Operationen einer Erweiterung gehen durch Überwachung und Schalter: Liste je Aufrufer, Meldung, eigener Grund', async () => {
    const operations = createContributedOperations([look])
    const { admit, endpoint } = await setup(true, {
      operations,
      callerOf: ({ folder }) => ({ ...ownAgent, environment: absolutePath(folder ?? '/u') })
    })
    const admitted = admit()
    if ('reason' in admitted) throw new Error(admitted.reason)
    const { handler } = admitted
    const changed = vi.fn()
    handler.onToolsChanged?.(changed)
    operations.add({
      handlers: { 'probe.look': { scope: callerScope, run: async () => ({ reason: 'probe-gone' }) } },
      enabled: (environment) => environment === '/u'
    })
    expect(changed).toHaveBeenCalledTimes(1)
    const client = { session: 's', server: 'minimap' as const, name: 'codex', version: '1' }
    const names = (folder: string) => handler.tools({ client, folder }).map(({ name }) => name)
    expect(names('/u')).toContain('probe_look')
    expect(names('/anders')).not.toContain('probe_look')
    await handler.call({ tool: 'probe_look', arguments: {}, client, folder: '/u' })
    await handler.call({ tool: 'probe_look', arguments: {}, client, folder: '/anders' })
    expect(endpoint.monitor().servers.minimap.calls.map(({ outcome }) => outcome)).toEqual([
      'extension-off',
      'probe-gone'
    ])
  })
})

describe('Schalter an der lokalen Tür (agenten-zugriff/14, 29)', () => {
  async function door() {
    const operations = createContributedOperations([look])
    const given = await setup(true, { operations })
    const started = vi.fn()
    operations.add({
      handlers: {
        'probe.look': {
          scope: callerScope,
          run: async ({ signal }) => {
            started()
            await new Promise((resolve) => signal.addEventListener('abort', resolve, { once: true }))
            return { reason: 'probe-gone' }
          }
        }
      },
      enabled: () => true
    })
    const gate = gateWhileOn(given.api.gate, minimapSwitch(given.settings))
    const caller = { ...ownAgent, environment: absolutePath('/u') }
    const ask = (signal?: AbortSignal) => gate.answer({ operation: 'probe.look', caller, input: {}, signal })
    return { ...given, gate, caller, ask, started }
  }

  it('aus: ein wartender Aufruf bricht ab, jeder weitere ebenso server-disabled', async () => {
    const { ask, set, started } = await door()
    const waiting = ask()
    await vi.waitFor(() => expect(started).toHaveBeenCalledOnce())
    set(false)
    await expect(waiting).resolves.toEqual({ reason: 'server-disabled' })
    await expect(ask()).resolves.toEqual({ reason: 'server-disabled' })
    expect(started).toHaveBeenCalledOnce()
  })

  it('aus: Die Liste ist leer; jeder Wechsel meldet sie neu, bis niemand mehr hört', async () => {
    const { gate, caller, set } = await door()
    const changed = vi.fn()
    const watched = gate.onAvailableChange(changed)
    expect(gate.available(caller).map(({ id }) => id)).toContain('probe.look')
    set(false)
    expect(changed).toHaveBeenCalledTimes(1)
    expect(gate.available(caller)).toEqual([])
    expect(gate.instructions(caller)).toBeUndefined()
    set(true)
    expect(changed).toHaveBeenCalledTimes(2)
    expect(gate.available(caller)).not.toEqual([])
    watched.dispose()
    set(false)
    expect(changed).toHaveBeenCalledTimes(2)
  })

  it('bricht der Client selbst ab, bleibt der Grund des Aufrufs', async () => {
    const { ask, started } = await door()
    const stop = new AbortController()
    const waiting = ask(stop.signal)
    await vi.waitFor(() => expect(started).toHaveBeenCalledOnce())
    stop.abort()
    await expect(waiting).resolves.toEqual({ reason: 'probe-gone' })
  })
})

describe('Schalter und Ströme an der lokalen Tür (agenten-zugriff/38)', () => {
  async function followed() {
    const operations = createContributedOperations([follow])
    const given = await setup(true, { operations })
    const source = counterStream()
    operations.add({ handlers: { 'demo.follow': { scope: callerScope, open: async () => source } } })
    const call = (signal?: AbortSignal) => ({ operation: 'demo.follow', caller: ownAgent, input: {}, signal })
    let watchers = 0
    const own = minimapSwitch(given.settings)
    const gate = gateWhileOn(given.api.gate, {
      on: own.on,
      onChange(listener) {
        watchers += 1
        const watched = own.onChange(listener)
        let open = true
        return {
          dispose() {
            if (open) watchers -= 1
            open = false
            watched.dispose()
          }
        }
      }
    })
    return { ...given, gate, source, call, watchers: () => watchers }
  }

  async function reading(gate: Pick<AgentApiGate, 'subscribe'>, call: Parameters<AgentApiGate['subscribe']>[0]) {
    const stream = await gate.subscribe(call)
    if ('reason' in stream) throw new Error(stream.reason)
    const elements = stream[Symbol.asyncIterator]()
    expect(await elements.next()).toEqual({ done: false, value: { seq: 0, snapshot: { count: 0 } } })
    return elements
  }

  it('aus: Der Strom endet mit server-disabled, ungelesene Änderungen fallen weg, und die Quelle ist abgemeldet', async () => {
    const { gate, source, call, set, watchers } = await followed()
    const elements = await reading(gate, call())
    source.add(1)
    expect(await elements.next()).toEqual({ done: false, value: { seq: 1, change: { added: 1 } } })
    source.add(2)
    set(false)
    set(true)
    expect(source.subscribers()).toBe(0)
    expect(await elements.next()).toEqual({ done: false, value: { reason: 'server-disabled' } })
    expect(await elements.next()).toEqual({ done: true, value: undefined })
    expect(watchers()).toBe(0)
  })

  it('ein wartender Leser erfährt es sofort; ohne die eigene Fassung liefe der Strom am Schalter vorbei', async () => {
    const { api, gate, source, call, set } = await followed()
    const guarded = await reading(gate, call())
    const bare = await reading(api.gate, call())
    const waiting = guarded.next()
    set(false)
    expect(await waiting).toEqual({ done: false, value: { reason: 'server-disabled' } })
    // Das Tor selbst kennt den Schalter nicht: Sein Strom läuft weiter.
    source.add(5)
    expect(await bare.next()).toEqual({ done: false, value: { seq: 1, change: { added: 5 } } })
    expect(source.subscribers()).toBe(1)
    await bare.return?.()
  })

  it('eine abgeholte, noch nicht geschriebene Änderung gilt nach dem Schalter nicht mehr, das Ende schon (STROM-5)', async () => {
    const { gate, source, call, set } = await followed()
    const stream = await gate.subscribe(call())
    if ('reason' in stream) throw new Error(stream.reason)
    const elements = stream[Symbol.asyncIterator]()
    await elements.next()
    source.add(1)
    await elements.next()
    expect(holds(stream)).toBe(true)
    set(false)
    expect(holds(stream)).toBe(false)
    expect(await elements.next()).toEqual({ done: false, value: { reason: 'server-disabled' } })
    expect(holds(stream)).toBe(true)
  })

  it('geht der Schalter mitten im Abruf aus, geht das eine letzte Element hinaus (STROM-5)', async () => {
    const { gate, source, call, set } = await followed()
    const stream = await gate.subscribe(call())
    if ('reason' in stream) throw new Error(stream.reason)
    const elements = stream[Symbol.asyncIterator]()
    await elements.next()
    source.add(1)
    const pulled = elements.next()
    set(false)
    expect(await pulled).toEqual({ done: false, value: { reason: 'server-disabled' } })
    expect(holds(stream)).toBe(true)
  })

  it('schon aus: kein Abonnement; geht er beim Öffnen aus, ist es derselbe Grund', async () => {
    const { gate, source, call, set, watchers } = await followed()
    const opening = gate.subscribe(call())
    set(false)
    const stream = await opening
    if ('reason' in stream) expect(stream).toEqual({ reason: 'server-disabled' })
    else for await (const element of stream) expect(element).toEqual({ reason: 'server-disabled' })
    await expect(gate.subscribe(call())).resolves.toEqual({ reason: 'server-disabled' })
    expect(source.subscribers()).toBe(0)
    expect(watchers()).toBe(0)
  })

  it('Abbestellen bleibt Abbestellen, und niemand hört dem Schalter danach noch zu', async () => {
    const { gate, source, call, watchers } = await followed()
    const stop = new AbortController()
    const elements = await reading(gate, call(stop.signal))
    expect(watchers()).toBe(1)
    stop.abort()
    expect(watchers()).toBe(0)
    expect(await elements.next()).toEqual({ done: false, value: { ended: true } })
    const left = await reading(gate, call())
    await left.return?.()
    expect(watchers()).toBe(0)
    expect(source.subscribers()).toBe(0)
  })
})
