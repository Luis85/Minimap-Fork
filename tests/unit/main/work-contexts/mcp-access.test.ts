import { describe, expect, it, vi } from 'vitest'
import { createAgentTools, createMcpAccess, createWorkContexts, recipientOf } from '@src/main/work-contexts'
import type { Identity } from '@src/main/work-contexts/sessions'
import type { FactFiles } from '@src/main/work-contexts/checkout-facts'
import { MCP_REDEEM_WINDOW_MS, MCP_TOKEN_VARIABLE } from '@src/shared/work-contexts/mcp-access'
import { absolutePath } from '@src/shared/brands'
import { memoryWorkContextStore } from '@tests/fakes/work-context-store'
import { fakeStudioToolHost } from '@tests/fakes/studio-tool-host'

/** Ordner ohne Repository, je ein eigenes Projekt. */
const files: FactFiles = {
  kind: async () => undefined,
  readText: async () => undefined,
  realPath: async (path) => path,
  directoryId: async (path) => 'id:' + path
}
const env = absolutePath('/projekt/a')
const user = { kind: 'user' } as const
const goal = { id: 'c3a1b2d4-5e6f-4a7b-8c9d-0e1f2a3b4c5d', section: 'goal', text: 'Ziel' }
const task = { id: 'a1b2c3d4-0000-4000-8000-000000000001', section: 'open-tasks', text: 'P1 Prüfen' }
const note = { id: 'a1b2c3d4-0000-4000-8000-000000000003', section: 'notes', text: 'privat' }
const denied = (cause: string) => ({ reason: 'denied', cause })
const valueOf = <T>(reply: { value: T } | object): T => {
  if (!('value' in reply)) throw new Error(JSON.stringify(reply))
  return reply.value
}

/** Zwei Terminal-Sessions im selben Ordner, je mit eigenem Prozess; `n1` ist eine native Session. */
const TERMINALS: Record<string, { instance: string; cwd: string; pid: number }> = {
  t1: { instance: 'claude', cwd: `${env}/wt`, pid: 41 },
  t2: { instance: 'claude', cwd: `${env}/wt`, pid: 42 }
}

async function setup() {
  let clock = 1000
  let ids = 0
  const contexts = createWorkContexts(
    memoryWorkContextStore(() => clock),
    files,
    () => clock
  )
  const made = valueOf(
    await contexts.as(user).create(env, {
      operationId: crypto.randomUUID(),
      title: 'Stand',
      entries: [goal, task, note],
      provenance: { origin: 'user' },
      template: 'feature'
    })
  )
  const host = fakeStudioToolHost()
  const listen = vi.spyOn(host, 'listen')
  const writeConfig = vi.spyOn(host, 'writeConfig')
  const changed = vi.fn()
  const access = createMcpAccess({
    contexts,
    host,
    now: () => clock,
    token: () => `token-${++ids}`,
    id: () => `00000000-0000-4000-8000-${String(++ids).padStart(12, '0')}`,
    platform: 'posix',
    terminalOf: async (environment, session) => {
      const terminal = environment === env ? TERMINALS[session] : undefined
      return terminal && { instance: terminal.instance, cwd: terminal.cwd }
    },
    verify: async (session, ppid) => TERMINALS[session]?.pid === ppid,
    changed
  })
  /** Das Token aus der Datei für `--mcp-config` der Session; leer, wenn keines wartet. */
  const tokenOf = (binding: { session: string }): string => {
    const text = host.configs.get(`wc-${binding.session}`)
    if (text === undefined) throw new Error('keine Datei')
    const config = JSON.parse(text) as { mcpServers: Record<string, { env: Record<string, string> }> }
    return config.mcpServers['minimap-work-contexts']!.env[MCP_TOKEN_VARIABLE]!
  }
  let next = 0
  /** Ein MCP-Prozess an der Pipe: löst ein und ruft Werkzeuge mit fortlaufender JSON-RPC-ID. */
  const process = (ppid: number, cwd = `${env}/wt`) => {
    const pipe = host.connect()
    let call = 0
    return {
      redeem: (token: string) => pipe.send({ op: 'redeem', id: ++next, token, pid: 99, ppid, cwd }),
      call: (tool: string, input: object = {}) => pipe.send({ op: 'call', id: ++call, tool, input }),
      close: () => pipe.close()
    }
  }
  /** Aktiviert, löst ein und erteilt eine Sessionfreigabe am Stand. */
  const bound = async (session: 't1' | 't2', use: 'target' | 'source' = 'target') => {
    const binding = valueOf(await access.activate(env, session))
    const token = tokenOf(binding)
    const mcp = process(TERMINALS[session]!.pid)
    expect(await mcp.redeem(token)).toMatchObject({ reply: { bound: true } })
    valueOf(await access.grant(env, made.id, binding.id, use))
    clock += 10
    return { binding, mcp, token }
  }
  return {
    contexts,
    access,
    host,
    listen,
    writeConfig,
    changed,
    id: made.id,
    tokenOf,
    process,
    bound,
    tick: () => (clock += 10)
  }
}

describe('Lokaler MCP-Zugang (Ticket 69)', () => {
  it('lauscht ohne Aktivierung nicht, schreibt keine Datei und kennt keine Bindung', async () => {
    const { access, host, listen, writeConfig } = await setup()
    expect(await access.list(env)).toEqual([])
    expect(access.bindingOf(env, 't1')).toBeUndefined()
    expect(listen).not.toHaveBeenCalled()
    expect(writeConfig).not.toHaveBeenCalled()
    expect(host.configs.size).toBe(0)
    // Ohne Pipe erreicht kein MCP-Prozess Minimap.
    expect(() => host.connect()).toThrow()
  })

  it('aktiviert nur für eine Terminal-Session des Ordners und nur, wenn der Build einen MCP-Prozess starten kann', async () => {
    const { access, writeConfig } = await setup()
    expect(await access.activate(env, 'n1')).toEqual({ reason: 'not-terminal' })
    expect(await access.activate(absolutePath('/projekt/b'), 't1')).toEqual({ reason: 'not-terminal' })
    expect(writeConfig).not.toHaveBeenCalled()
    const packaged = createMcpAccess({
      contexts: createWorkContexts(
        memoryWorkContextStore(() => 1),
        files,
        () => 1
      ),
      host: { ...fakeStudioToolHost(), server: undefined },
      now: () => 1,
      token: () => 't',
      id: () => crypto.randomUUID(),
      platform: 'posix',
      terminalOf: async () => ({ instance: 'claude', cwd: env }),
      verify: async () => true
    })
    expect(await packaged.activate(env, 't1')).toEqual({ reason: 'unavailable' })
  })

  it('verbindet erst nach Einlösen mit passender Herkunft und nimmt das Token aus der Datei', async () => {
    const { access, host, tokenOf, process, changed } = await setup()
    const binding = valueOf(await access.activate(env, 't1'))
    expect(binding).toMatchObject({ session: 't1', state: 'waiting', config: '/daten/studio-tool/wc-t1.json' })
    const token = tokenOf(binding)
    expect(access.bindingOf(env, 't1')).toBeUndefined()
    expect(await process(41).redeem(token)).toMatchObject({ reply: { bound: true } })
    expect(access.bindingOf(env, 't1')).toEqual({
      sessionId: 't1',
      providerId: 'mcp:claude',
      accountId: `mcp:${binding.id}`
    })
    // Der Pfad bleibt, damit die Session weiterläuft; das Token ist aus der Datei.
    expect(tokenOf(binding)).toBe('')
    expect(host.removed).toEqual([])
    expect(await access.list(env)).toEqual([{ id: binding.id, session: 't1', state: 'connected', created: 1000 }])
    expect(changed).toHaveBeenCalledWith(env)
  })

  it('führt eine ungeklärte Herkunft nicht zur Bindung: kein Werkzeug, das Token ist verbraucht', async () => {
    const { access, id, tokenOf, process } = await setup()
    const binding = valueOf(await access.activate(env, 't1'))
    const token = tokenOf(binding)
    const stranger = process(42)
    expect(await stranger.redeem(token)).toMatchObject({ reason: 'unverified' })
    expect(await stranger.call('read_work_context', { id })).toMatchObject({ reason: 'not-bound' })
    // Auch die richtige Session kann das verbrauchte Token nicht mehr einlösen.
    expect(await process(41).redeem(token)).toMatchObject({ reason: 'revoked' })
    expect(await process(41, '/anderswo').redeem('token-unbekannt')).toMatchObject({ reason: 'unknown-token' })
    expect(access.bindingOf(env, 't1')).toBeUndefined()
    expect(await access.grant(env, id, binding.id, 'target')).toEqual(denied('unclear-identity'))
  })

  it('weist einen fremden Arbeitsordner und ein abgelaufenes Token ab', async () => {
    const { access, tokenOf, process, tick } = await setup()
    const first = valueOf(await access.activate(env, 't1'))
    expect(await process(41, '/projekt/b').redeem(tokenOf(first))).toMatchObject({ reason: 'wrong-environment' })
    const second = valueOf(await access.activate(env, 't1'))
    const token = tokenOf(second)
    for (let i = 0; i * 10 <= MCP_REDEEM_WINDOW_MS; i += 1) tick()
    expect(await process(41).redeem(token)).toMatchObject({ reason: 'expired' })
    expect(await access.list(env)).toMatchObject([{ state: 'revoked' }, { state: 'expired' }])
  })

  it('vererbt nichts an eine zweite Verbindung oder ein zweites Terminal im selben Ordner', async () => {
    const { access, id, tokenOf, process, bound } = await setup()
    const { token, mcp } = await bound('t1')
    expect(await mcp.call('list_work_contexts')).toMatchObject({ reply: { value: [{ id }] } })
    // Dasselbe Token aus einem zweiten Prozess: Wiederholung, keine Bindung.
    const copy = process(41)
    expect(await copy.redeem(token)).toMatchObject({ reason: 'replay' })
    expect(await copy.call('list_work_contexts')).toMatchObject({ reason: 'not-bound' })
    // Das zweite Terminal hat keine Bindung und keine Freigabe.
    expect(access.bindingOf(env, 't2')).toBeUndefined()
    const other = valueOf(await access.activate(env, 't2'))
    const second = process(42)
    expect(await second.redeem(tokenOf(other))).toMatchObject({ reply: { bound: true } })
    expect(await second.call('read_work_context', { id })).toMatchObject({ reply: denied('no-grant') })
    expect(await second.call('list_work_contexts')).toMatchObject({ reply: { value: [] } })
  })

  it('lässt nach Widerruf den nächsten Zugriff scheitern, auch auf frühere und feste Fassungen', async () => {
    const { access, contexts, id, bound, tokenOf, process } = await setup()
    const { binding, mcp } = await bound('t1', 'source')
    expect(await mcp.call('load_work_context', { id, sections: ['goal'], revision: 1 })).toMatchObject({
      reply: { value: { id, revision: 1 } }
    })
    valueOf(await access.revoke(env, binding.id))
    for (const [tool, input] of [
      ['read_work_context', { id }],
      ['load_work_context', { id, sections: ['goal'], revision: 1 }],
      ['work_context_history', { id }],
      ['list_work_contexts', {}]
    ] as const)
      expect(await mcp.call(tool, input)).toMatchObject({ reason: 'revoked' })
    // Die Freigabe ist im Bestand widerrufen; eine neue Bindung derselben Session ist eine neue Identität.
    expect(valueOf(await contexts.access(env, id)).grants).toMatchObject([{ revoked: expect.any(Number) }])
    const again = valueOf(await access.activate(env, 't1'))
    const fresh = process(41)
    expect(await fresh.redeem(tokenOf(again))).toMatchObject({ reply: { bound: true } })
    for (const input of [
      { id, sections: ['goal'], revision: 1 },
      { id, sections: ['goal'] }
    ])
      expect(await fresh.call('load_work_context', input)).toMatchObject({ reply: denied('identity-changed') })
    expect(await fresh.call('work_context_history', { id })).toMatchObject({ reply: denied('identity-changed') })
  })

  it('lässt nach Widerruf der Freigabe im Bestand den nächsten Zugriff bei offener Verbindung scheitern', async () => {
    const { contexts, id, bound, tick } = await setup()
    const { mcp } = await bound('t1', 'source')
    const [grant] = valueOf(await contexts.access(env, id)).grants
    valueOf(await contexts.revoke(env, id, grant!.id))
    tick()
    for (const [tool, input] of [
      ['load_work_context', { id, sections: ['goal'], revision: 1 }],
      ['work_context_history', { id }],
      ['read_work_context', { id }]
    ] as const)
      expect(await mcp.call(tool, input)).toMatchObject({ reply: denied('revoked') })
  })

  it('beendet die Bindung samt Freigaben, wenn die Verbindung abbricht', async () => {
    const { access, contexts, id, bound } = await setup()
    const { mcp } = await bound('t1')
    mcp.close()
    await vi.waitFor(async () => expect(await access.list(env)).toMatchObject([{ state: 'ended' }]))
    expect(access.bindingOf(env, 't1')).toBeUndefined()
    expect(valueOf(await contexts.access(env, id)).grants).toMatchObject([{ revoked: expect.any(Number) }])
  })

  it('ersetzt eine frühere Aktivierung derselben Session', async () => {
    const { access, tokenOf, process } = await setup()
    const first = valueOf(await access.activate(env, 't1'))
    const old = tokenOf(first)
    valueOf(await access.activate(env, 't1'))
    expect(await process(41).redeem(old)).toMatchObject({ reason: 'revoked' })
  })

  it('wertet gleiche JSON-RPC-IDs zweier Verbindungen als verschiedene Vorgänge', async () => {
    const { access, contexts, id, tokenOf, process } = await setup()
    valueOf(await contexts.setSectionRight(env, id, { section: 'tests', role: 'edit', confirm: false, export: true }))
    let revision = 1
    for (const round of [1, 2]) {
      const binding = valueOf(await access.activate(env, 't1'))
      const mcp = process(41)
      expect(await mcp.redeem(tokenOf(binding))).toMatchObject({ reply: { bound: true } })
      valueOf(await access.grant(env, id, binding.id, 'target'))
      await new Promise((done) => setTimeout(done, 0))
      const reply = (await mcp.call('report_work_context_progress', {
        id,
        base: revision,
        tests: [`Lauf ${round}`]
      })) as {
        reply: { value: { revision: number; applied: number } }
      }
      // Jede Verbindung beginnt bei ID 1; ohne eigene Kennung wäre der zweite Lauf eine Wiederholung.
      expect(reply.reply.value.applied).toBe(1)
      revision = reply.reply.value.revision
      mcp.close()
    }
    expect(revision).toBe(3)
  })

  it('kennt nur die eigenen Werkzeugnamen und liest die Eingabe mit Schema', async () => {
    const { id, bound } = await setup()
    const { mcp } = await bound('t1')
    expect(await mcp.call('delete_everything', { id })).toMatchObject({ reason: 'unknown-tool' })
    expect(await mcp.call('read_work_context', { id: 'kein-stand' })).toMatchObject({ reply: { reason: 'invalid' } })
  })
})

describe('Gleiche Rechte, gleiche Ergebnisse: nativ und MCP (Ticket 69)', () => {
  /** Ein Stand, eine Sessionfreigabe und ein Zugang je Weg; der Nutzer ändert danach den Stand. */
  async function both() {
    const mcp = await setup()
    const native: Identity = { sessionId: 'n1', providerId: 'codex', accountId: 'konto-a' }
    valueOf(await mcp.contexts.grant(env, mcp.id, { scope: 'session', use: 'target', recipient: recipientOf(native) }))
    const tools = createAgentTools({
      contexts: mcp.contexts,
      bindingOf: (environment, session) => (environment === env && session === 'n1' ? native : undefined),
      channel: async () => 'confirmed'
    })
    let calls = 0
    const viaNative = (input: object) => tools.call({ environment: env, sessionId: 'n1', call: `n-${++calls}` }, input)
    const { mcp: terminal } = await mcp.bound('t1')
    const viaMcp = async (tool: string, input: object) =>
      ((await terminal.call(tool, input)) as { reply: unknown }).reply
    return { ...mcp, viaNative, viaMcp }
  }
  /** Ohne die Kennungen, die je Vorgang und Weg neu entstehen. */
  const shape = (value: unknown) =>
    JSON.parse(
      JSON.stringify(value)
        .replace(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/g, '<id>')
        .replace(/"(n1|t1|codex|mcp:claude|konto-a|mcp:<id>)"/g, '"<wer>"')
    ) as unknown

  it('liefert Liste, Lesen, Nachladen und Historie identisch', async () => {
    const { id, viaNative, viaMcp } = await both()
    expect(await viaMcp('list_work_contexts', {})).toEqual(await viaNative({ op: 'list' }))
    expect(await viaMcp('read_work_context', { id })).toEqual(await viaNative({ op: 'read', id }))
    const load = { id, sections: ['goal', 'notes'], revision: 1 }
    expect(await viaMcp('load_work_context', load)).toEqual(await viaNative({ op: 'load', ...load }))
    expect(await viaMcp('work_context_history', { id })).toEqual(await viaNative({ op: 'history', id }))
  })

  it('behandelt Vorschläge und Konflikte gleich', async () => {
    const { id, contexts, viaNative, viaMcp } = await both()
    const change = { id, base: 1, changes: [{ kind: 'edit', id: goal.id, text: 'besseres Ziel' }] }
    const native = await viaNative({ op: 'suggest', ...change })
    const viaTerminal = await viaMcp('suggest_work_context_change', change)
    expect(shape(viaTerminal)).toEqual(shape(native))
    expect(viaTerminal).toMatchObject({
      value: { revision: 1, applied: 0, suggestions: [{ section: 'goal', base: 1 }] }
    })
    // Der Nutzer ändert den Stand; beide reichen gegen die alte Fassung ein.
    valueOf(
      await contexts.as(user).update(env, id, {
        operationId: crypto.randomUUID(),
        base: 1,
        changes: [{ kind: 'edit', id: goal.id, text: 'Ziel des Nutzers' }],
        provenance: { origin: 'user' }
      })
    )
    const stale = { id, base: 1, changes: [{ kind: 'edit', id: goal.id, text: 'veraltet' }], propose: true }
    const staleMcp = await viaMcp('suggest_work_context_change', stale)
    // Gegen die alte Fassung: kein stilles Überschreiben, sondern ein Vorschlag auf Basis 1 an Revision 2.
    expect(staleMcp).toMatchObject({ value: { revision: 2, applied: 0, suggestions: [{ section: 'goal', base: 1 }] } })
    expect(shape(staleMcp)).toEqual(shape(await viaNative({ op: 'suggest', ...stale })))
    // Privat bleibt privat, auf beiden Wegen.
    const privateNote = { id, base: 2, changes: [{ kind: 'edit', id: note.id, text: 'x' }] }
    expect(await viaMcp('suggest_work_context_change', privateNote)).toEqual(denied('private'))
    expect(await viaNative({ op: 'suggest', ...privateNote })).toEqual(denied('private'))
  })
})
