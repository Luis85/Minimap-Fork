/**
 * Die Agenten im Zusammenbau: der echte Turn von Claude Code über einer simulierten CLI, die echten Tokens je Session
 * und die Ereignisse des Katalogs. Der Gedanke bekommt den Server `minimap` und ein Token für genau diesen Agenten.
 * Das Mini-Brain liest über das echte Tor mit Register, Handlern und Ansicht je Fenster (agenten-zugriff/22).
 */
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, describe, expect, it, vi } from 'vitest'
import { composeActivations, type Activations } from '@src/main/app/agent-activation-parts'
import { createAgentActivations } from '@src/main/agents'
import { readProfileFile } from '@src/shared/agent-profiles/read'
import { createAppData } from '@src/main/adapters/app-data'
import { jsonProfile } from '@src/main/adapters/app-data/profile'
import { claudeTurns } from '@src/main/adapters/claude-provider/turns'
import {
  agentApiHandlers,
  callerOfTokens,
  createAccessRegister,
  createAgentApiGate,
  createSessionTokens,
  minimapAgentCaller,
  sessionVariables
} from '@src/main/agent-api'
import { agentApiHostParts } from '@src/main/app/agent-api-host-parts'
import { rememberedAgentSessions } from '@src/main/app/agent-sessions'
import { composeMinimapAgents, journalNames } from '@src/main/app/minimap-agents-parts'
import { createPluginContributions } from '@src/main/ipc/plugins/contributions'
import type { AppFiles } from '@src/main/host'
import type { ClaudeProcess } from '@src/main/ports/claude-cli'
import type { AgentChatReply, AgentChats } from '@src/main/ports/agent-chats'
import { localEvents } from '@src/main/page/local-events'
import { createStateSource } from '@src/main/page/state-source'
import { createSessionOwnership, type ProviderPolicy } from '@src/main/providers'
import type { Logger } from '@src/main/ports/logger'
import type { McpTokenFile } from '@src/main/ports/mcp-endpoint'
import type { AutomaticSessionsStore } from '@src/main/ports/session-origins'
import type { AccountHold } from '@src/main/ports/unattended-account'
import * as v from 'valibot'
import { agentIdSchema, type HeldCaller } from '@src/shared/agent-api/caller'
import { KERNEL_OPERATIONS } from '@src/shared/agent-api/kernel-operations'
import type { SessionServerCommand } from '@src/shared/agent-api/session-server'
import type { ProviderAuthStatus } from '@src/shared/agent-provider'
import { AGENT_TOKEN_VARIABLE, profileAgentId, SESSION_AGENT_ID } from '@src/shared/agent-api/caller-tokens'
import { SHIPPED_AGENT_NAME, SHIPPED_AGENT_ID } from '@src/shared/agent-profiles/shipped-agent'
import { absolutePath, eventIdOf } from '@src/shared/brands'
import { messages } from '@src/shared/i18n/current'
import { catalogueTexts } from '@src/shared/prompts/text-of'
import { noServices } from '@tests/fakes/agent-board'
import { noCatalog } from '@tests/fakes/agent-catalog'
import { noProposals } from '@tests/fakes/autopilot-proposals'
import { cliCallsOver } from '@tests/fakes/cli-calls'
import { windowlessCore } from '@tests/fakes/core-status'
import { noEcsModel } from '@tests/fakes/ecs-model'
import { recordingEvents } from '@tests/fakes/event-sink'
import { memoryFiles } from '@tests/fakes/memory-files'
import { memoryTokenFile } from '@tests/fakes/mcp-endpoint'
import { sid } from '@tests/fakes/session-id'
import { fakeViewWindows, noShow } from '@tests/fakes/views'
import { fakeWindowCapture } from '@tests/fakes/window-capture'

const root = absolutePath('/projects/demo')
const agentId = v.parse(agentIdSchema, SHIPPED_AGENT_ID)
const message = '0b6f3d2e-8a41-4c5d-9e7f-1a2b3c4d5e6f'

/** Das echte Tor über einem Fenster der Umgebung; `ask` ruft es wie der Aufrufer eines Tokens oder des Mini-Brains. */
function door() {
  const windows = fakeViewWindows()
  const { capture } = fakeWindowCapture({ 1: { width: 20, height: 10, scale: 1 } })
  const access = createAccessRegister({
    now: () => 1_000,
    timer: () => ({ dispose: () => undefined }),
    events: recordingEvents(),
    platform: 'posix',
    preGranted: () => ({})
  })
  const gate = createAgentApiGate({
    operations: KERNEL_OPERATIONS,
    handlers: agentApiHandlers({
      ...noShow,
      ...{ views: windows.views, capture, ecsModel: noEcsModel, autopilots: noProposals, core: windowlessCore() },
      services: noServices,
      catalog: noCatalog
    }),
    access
  })
  const answer = vi.spyOn(gate, 'answer')
  const show = (included = true) =>
    windows.views.changed(windows.open(1, root, { focused: true }), {
      subject: { kind: 'file', entry: 'src/a.ts', line: 3 },
      included
    })
  return { access, gate, answer, show }
}

const appFilesOf = (packaged: boolean) =>
  ({ info: () => ({ packaged }), file: (...path: string[]) => ['/daten', ...path].join('/') }) as unknown as AppFiles

const fakeServer: SessionServerCommand = { command: '/opt/minimap', args: ['--minimap-mcp-server=minimap'] }

/** `server`: der Befehl, den der Zusammenbau dem Gedanken gibt; ohne ist der Schalter der Agenten-API aus. */
function setup({
  server = fakeServer,
  allowed = true,
  stop = allowed ? undefined : 'not-permitted',
  status = 'signed-in',
  held = Promise.resolve(),
  remembered,
  inbox = true,
  project
}: {
  project?: { files: ReturnType<typeof memoryFiles>; activations: Activations }
  server?: SessionServerCommand | false
  allowed?: boolean
  /** Warum die Freigabe den Turn ablehnt, und der Stand der Anmeldung. */
  stop?: ReturnType<ProviderPolicy['turnStop']>
  status?: ProviderAuthStatus
  held?: Promise<void>
  /** Wo die Sessions der Agenten gemerkt sind; ohne merkt sie niemand. */
  remembered?: AutomaticSessionsStore
  inbox?: boolean
} = {}) {
  const tokens = createSessionTokens()
  const { gate, ...api } = door()
  const presented: string[] = []
  const seen: { args: readonly string[]; stdin: string; agent: unknown }[] = []
  const run: NonNullable<ClaudeProcess['printClaude']> = async (args, options, stdout) => {
    const write = (value: object) => stdout(JSON.stringify(value) + '\n')
    if (args.includes('auth')) {
      write({ loggedIn: true, authMethod: 'claude.ai', apiProvider: 'firstParty' })
      return { exitCode: 0, stderr: '' }
    }
    const session_id = args[args.indexOf('--session-id') + 1]!
    const token = options.env?.['MINIMAP_AGENT_TOKEN']
    seen.push({ args, stdin: options.stdin, agent: token && tokens.recognize(token) })
    if (token) presented.push(token)
    const stopped = new Promise<'stopped'>((resolve) =>
      options.signal.addEventListener('abort', () => resolve('stopped'), { once: true })
    )
    if ((await Promise.race([held, stopped])) === 'stopped') return { reason: 'canceled' }
    write({ type: 'system', subtype: 'init', session_id })
    write({ type: 'result', is_error: false, session_id, structured_output: { kind: 'reply', body: 'Das Board.' } })
    return { exitCode: 0, stderr: '' }
  }
  const turns = claudeTurns(cliCallsOver(run), { available: async () => true, permissions: async () => ({}) })
  const contributions = createPluginContributions({ error: vi.fn() })
  const replies: AgentChatReply[] = []
  const open = [{ chat: 'c1', id: message, text: 'Was sehe ich?' }]
  const rootOf = vi.fn<AgentChats['rootOf']>(async () => root)
  if (inbox)
    contributions.add('inbox', {
      agentChats: {
        rootOf,
        open: async () => open,
        async reply(_root, _agentId, reply) {
          replies.push(reply)
          return { ok: true }
        },
        halt: async () => undefined,
        paused: async () => () => false,
        follow: () => ({ dispose: () => undefined })
      }
    })
  const events = localEvents(vi.fn())
  const ownership = createSessionOwnership()
  const logins = createStateSource<[]>()
  const agents = composeMinimapAgents({
    files: project?.files ?? memoryFiles({}),
    activations: project?.activations,
    log: { error: vi.fn() },
    key: memoryTokenFile(),
    prompts: { filled: catalogueTexts('de') },
    contributions,
    events,
    server: () => server || undefined,
    tokenOfAgent: (agentId) => sessionVariables(tokens, () => root, agentId),
    accounts: {
      of: () => 'claude' as never,
      hold: async (): Promise<AccountHold | undefined> => undefined
    },
    gitChecked: async () => undefined,
    loginChanged: [(listener) => logins.on(listener)],
    agentOf: () => ({ turns, authStatus: async () => status }),
    policy: { turns: (given) => given, turnStop: () => stop, accountStop: () => undefined },
    ownership: remembered
      ? rememberedAgentSessions({ store: remembered, ownership, contributions, log: { error: vi.fn() } }).ownership
      : ownership,
    gate
  })
  return { agents, rootOf, logins, contributions, events, replies, seen, tokens, open, presented, gate, ...api }
}

describe('Minimap-Agenten im Zusammenbau', () => {
  it('überlässt aktivierte Projektpost der Inbox und öffnet nur für den mitgelieferten Agenten Chats', async () => {
    const source = readFileSync('fixtures/agents/project/profile.md', 'utf8')
    const profile = readProfileFile('helper.md', source)
    if ('reason' in profile) throw new Error(profile.reason)
    const files = memoryFiles({ '.minimap/agents/helper/profile.md': source })
    let raw: Record<string, unknown> | undefined
    const store = createAgentActivations({
      key: (folder) => folder,
      read: () => ({ ok: true, value: raw }),
      update: (_, change) => {
        raw = v.parse(v.record(v.string(), v.unknown()), change(raw))
        return { ok: true }
      }
    })
    const activations = composeActivations({
      files,
      store,
      journal: { give: () => ({ ok: true }), take: vi.fn() },
      platform: 'posix',
      changed: vi.fn()
    })
    const owner = { kind: 'owner', environment: root } as const
    const shown = await activations.preview(owner, profile.id)
    expect(await activations.activate(owner, profile.id, shown!.revision, 'view')).toEqual({ ok: true })
    const { agents, rootOf, contributions, tokens } = setup({ project: { files, activations } })
    const opened = contributions.windowOpened(root)
    try {
      expect(await agents.projectInbox?.active(root, profile)).toBe(true)
      expect(await agents.overview(root)).toContainEqual(
        expect.objectContaining({ id: profile.id, activation: expect.objectContaining({ state: 'active' }) })
      )
      expect(rootOf).toHaveBeenCalledWith(root, SHIPPED_AGENT_ID, 'shipped')
      expect(rootOf).not.toHaveBeenCalledWith(root, profile.id, 'project')
    } finally {
      opened.dispose()
      agents.dispose()
      tokens.dispose()
    }
  })

  it('denkt mit Claude Code: nur lesend, mit dem Server `minimap` und einem Token des Agenten für die Dauer des Turns', async () => {
    const { contributions, replies, seen, tokens, presented } = setup()
    const opened = contributions.windowOpened(root)
    await vi.waitFor(() => expect(replies).toHaveLength(1))
    expect(replies[0]).toMatchObject({ chat: 'c1', message, text: 'Das Board.' })
    const [turn, ...more] = seen
    expect(more).toEqual([])
    expect(turn!.agent).toMatchObject({ agentId: SHIPPED_AGENT_ID, environment: root })
    const config = turn!.args[turn!.args.indexOf('--mcp-config') + 1]!
    expect(Object.keys((JSON.parse(config) as { mcpServers: object }).mcpServers)).toEqual(['minimap'])
    expect(turn!.args[turn!.args.indexOf('--allowedTools') + 1]).toBe('mcp__minimap__*')
    expect(JSON.stringify(turn!.args)).not.toContain('mma_')
    expect(turn!.stdin).toContain('Was sehe ich?')
    const [own] = await contributions.ownSessions()
    expect(own).toBe(turn!.args[turn!.args.indexOf('--session-id') + 1])
    expect(contributions.runningWork()).toEqual([])
    expect(tokens.ended(presented[0]!)).toBe(true)
    opened.dispose()
    tokens.dispose()
  })

  it.each([true, false])(
    'denkt mit dem Befehl, den die App selbst zusammenbaut (REL-3), ausgeliefert: %s',
    async (packaged) => {
      const server = agentApiHostParts('linux', '/app/out/main/index.js').agentApiServer!(appFilesOf(packaged))
      const { contributions, replies, seen } = setup({ server })
      contributions.windowOpened(root)
      await vi.waitFor(() => expect(replies).toHaveLength(1))
      expect(replies[0]!.text).toBe('Das Board.')
      const { args } = seen[0]!
      expect(JSON.parse(args[args.indexOf('--mcp-config') + 1]!)).toMatchObject({
        mcpServers: { minimap: { command: process.execPath, args: server.args } }
      })
    }
  )

  it('beendet mit „Stoppen“ nur den Prozess dieses Gedankens; der andere Chat bekommt seine Antwort (REL-4)', async () => {
    let release = (): void => undefined
    const held = new Promise<void>((resolve) => (release = resolve))
    const { agents, contributions, open, replies, seen } = setup({ held })
    open.push({ chat: 'c2', id: 'zwei', text: 'Und hier?' })
    contributions.windowOpened(root)
    await vi.waitFor(() => expect(seen).toHaveLength(2))
    expect(agents.stop(root, { agent: SHIPPED_AGENT_ID, chat: 'c1', message })).toBe(true)
    await vi.waitFor(() => expect(replies).toHaveLength(1))
    const { replies: texts, faults } = messages().agentMessages.shipped
    expect(replies[0]).toMatchObject({ chat: 'c1', message, text: texts.thoughtFailed(faults.canceled) })
    release()
    await vi.waitFor(() => expect(replies).toHaveLength(2))
    expect(replies[1]).toMatchObject({ chat: 'c2', text: 'Das Board.' })
  })

  it('denkt ohne Server und Token, wenn der Schalter der Agenten-API aus ist', async () => {
    const { contributions, replies, seen } = setup({ server: false })
    contributions.windowOpened(root)
    await vi.waitFor(() => expect(replies).toHaveLength(1))
    expect(seen[0]!.agent).toBeUndefined()
    expect(seen[0]!.args).not.toContain('--mcp-config')
  })

  it('ruft kein Modell, wenn die Regeln der Umgebung keinen Turn erlauben', async () => {
    const { agents, contributions, replies, seen } = setup({ allowed: false })
    contributions.windowOpened(root)
    await vi.waitFor(() => expect(replies).toHaveLength(1))
    expect(seen).toEqual([])
    expect(await agents.overview(root)).toMatchObject([{ id: SHIPPED_AGENT_ID, name: 'Minimap', brain: false }])
  })

  it.each([
    [{ stop: 'provider-off' }, 'provider-off'],
    [{ stop: 'account-off' }, 'account-off'],
    [{ stop: 'project-unknown' }, 'project-unknown'],
    [{ stop: 'git-unusable' }, 'git-unusable'],
    [{ status: 'signed-out' }, 'signed-out'],
    [{ status: 'unavailable' }, 'unavailable'],
    // Eine nicht lesbare Anmeldung prüft der Turn selbst.
    [{ status: 'unknown' }, undefined]
  ] as const)('gibt den Grund an Status und Antwort weiter: %j (REL-5)', async (given, brainStop) => {
    const { agents, contributions, replies } = setup(given)
    contributions.windowOpened(root)
    await vi.waitFor(() => expect(replies).toHaveLength(1))
    const [agent] = await agents.overview(root)
    expect(agent?.brainStop).toBe(brainStop)
    if (brainStop) expect(replies[0]!.text).toBe(messages().agentMessages.shipped.replies.unavailable(brainStop))
  })

  it('meldet nach einer Änderung der Anmeldung einen neuen Stand, bis zum Abbau', () => {
    const { agents, logins } = setup()
    const changed = vi.fn()
    agents.onChange(changed)
    logins.emit()
    expect(changed).toHaveBeenCalledTimes(1)
    agents.dispose()
    logins.emit()
    expect(changed).toHaveBeenCalledTimes(1)
  })

  it('ohne Fenster bleibt eine offene Nachricht liegen, auch eine neue; mit dem Fenster kommt die Antwort (workflow-board/77)', async () => {
    const { contributions, events, replies, seen } = setup()
    contributions.environmentOpened(root)
    events.deliver({
      ...{ name: 'inbox.message-received', id: eventIdOf('b', 1), at: 0 },
      payload: { environment: root, chat: 'c1', message, from: 'human' }
    } as never)
    await new Promise((done) => setTimeout(done, 50))
    expect([seen, replies]).toEqual([[], []])
    contributions.windowOpened(root)
    await vi.waitFor(() => expect(replies).toHaveLength(1))
  })

  it('hört auf Nachrichten des Menschen, nicht auf seine eigenen Antworten', async () => {
    const { contributions, events, open, replies } = setup({ allowed: false })
    contributions.windowOpened(root)
    await vi.waitFor(() => expect(replies).toHaveLength(1))
    open.push({ chat: 'c1', id: 'zwei', text: 'Und jetzt?' })
    const received = (from: string, number: number) =>
      events.deliver({
        name: 'inbox.message-received',
        id: eventIdOf('b', number),
        at: 0,
        payload: { environment: root, message, from }
      })
    received('agent', 1)
    await new Promise((resolve) => setTimeout(resolve, 20))
    expect(replies).toHaveLength(1)
    received('human', 2)
    await vi.waitFor(() => expect(replies).toHaveLength(2))
  })
})

describe('Das Mini-Brain am Tor der Agenten-API (agenten-zugriff/22)', () => {
  const text = 'Was ich gerade sehe:\nDatei · src/a.ts\nZeile 3'

  it('liest die Ansicht als `minimap-agent` mit der Kennung des Agenten, ohne Session', async () => {
    const { contributions, replies, answer, show } = setup({ allowed: false })
    show()
    contributions.windowOpened(root)
    await vi.waitFor(() => expect(replies).toHaveLength(1))
    expect(replies[0]!.text).toBe(messages().agentMessages.shipped.replies.viewAndOffer(text, 'not-permitted'))
    expect(answer).toHaveBeenCalledExactlyOnceWith({
      operation: 'view.show',
      caller: { kind: 'minimap-agent', agentId: SHIPPED_AGENT_ID, environment: root },
      input: {}
    })
  })

  it('gibt dem Gedanken die gelesene Ansicht mit', async () => {
    const { contributions, replies, seen, show } = setup()
    show()
    contributions.windowOpened(root)
    await vi.waitFor(() => expect(replies).toHaveLength(1))
    expect(seen[0]!.stdin).toContain('src/a.ts')
  })

  it('bekommt keine Ansicht, wenn „Seite mitsenden“ im Fenster aus ist', async () => {
    const { contributions, replies, answer, show } = setup({ allowed: false })
    show(false)
    contributions.windowOpened(root)
    await vi.waitFor(() => expect(replies).toHaveLength(1))
    expect(replies[0]!.text).toBe(messages().agentMessages.shipped.replies.unavailable('not-permitted'))
    await expect(answer.mock.results[0]!.value).resolves.toEqual({ reason: 'no-access' })
  })

  it('trennt zwei Profilkennungen und die gewöhnliche Session im selben Ordner (E89)', async () => {
    const { gate, access, show } = door()
    show()
    const tokens = createSessionTokens()
    const parts = { sessions: tokens, clients: { recognize: () => undefined } }
    function issue(id?: string) {
      const variables = sessionVariables(tokens, () => root, id ? v.parse(profileAgentId, id) : undefined)
      const issued = variables({ cwd: root, sessionId: sid(id ?? 'chat') })
      const agentToken = issued?.variables[AGENT_TOKEN_VARIABLE]
      if (!agentToken) throw new Error('Kein Token')
      const caller = callerOfTokens(parts, { agentToken }, 'mcp:probe')
      if ('reason' in caller) throw new Error(caller.reason)
      expect(caller).toMatchObject({ agentId: id ?? 'minimap', environment: root })
      return caller
    }
    const chat = issue()
    const assistant = issue(SHIPPED_AGENT_ID)
    const reviewer = issue('reviewer')
    const brain = minimapAgentCaller(agentId, root)
    expect([SHIPPED_AGENT_ID, SHIPPED_AGENT_NAME]).toEqual(['assistant', 'Minimap'])
    expect(v.is(profileAgentId, 'minimap')).toBe(false)
    const capture = (caller: typeof chat | HeldCaller) => gate.answer({ operation: 'view.capture', caller, input: {} })
    access.grant({ kind: 'agent', agentId: SESSION_AGENT_ID }, root, 'see')
    await expect(capture(chat)).resolves.toMatchObject({ ok: true })
    for (const other of [assistant, reviewer, brain])
      await expect(capture(other)).resolves.toMatchObject({ reason: 'access-pending' })
    access.grant({ kind: 'agent', agentId }, root, 'see')
    for (const own of [assistant, brain]) await expect(capture(own)).resolves.toMatchObject({ ok: true })
    await expect(capture(reviewer)).resolves.toMatchObject({ reason: 'access-pending' })
    access.revoke({ kind: 'agent', agentId }, root)
    await expect(capture(assistant)).resolves.toEqual({ reason: 'access-revoked' })
    await expect(capture(chat)).resolves.toMatchObject({ ok: true })
    tokens.dispose()
  })

  it('teilt eine Freigabe mit zwei Sessions des Agenten; der Widerruf endet sie überall', async () => {
    let release = (): void => undefined
    const held = new Promise<void>((resolve) => (release = resolve))
    const { access, contributions, gate, open, presented, replies, show, tokens } = setup({ held })
    show()
    open.push({ chat: 'c2', id: 'zwei', text: 'Und hier?' })
    contributions.windowOpened(root)
    await vi.waitFor(() => expect(presented).toHaveLength(2))
    const sessions = presented.map((agentToken) =>
      callerOfTokens({ sessions: tokens, clients: { recognize: () => undefined } }, { agentToken }, 'cli')
    )
    expect(new Set(sessions.map((caller) => 'sessionId' in caller && caller.sessionId)).size).toBe(2)
    const callers = [minimapAgentCaller(agentId, root), ...sessions]
    const look = (caller: (typeof sessions)[number] | HeldCaller) =>
      gate.answer({ operation: 'view.capture', caller, input: {} })
    const holder = { kind: 'agent', agentId } as const

    access.grant(holder, root, 'see')
    for (const caller of callers) await expect(look(caller)).resolves.toMatchObject({ ok: true })
    access.revoke(holder, root)
    for (const caller of callers) await expect(look(caller)).resolves.toEqual({ reason: 'access-revoked' })

    release()
    await vi.waitFor(() => expect(replies).toHaveLength(2))
  })
})

describe('Sessions des Agenten', () => {
  const folder = mkdtempSync(join(tmpdir(), 'agent-sessions-'))
  afterAll(() => rmSync(folder, { recursive: true, force: true }))
  /** Der Speicher, wie ihn jeder Start der App neu aus derselben Datei liest. */
  const stored = (): AutomaticSessionsStore => {
    const log = { error: vi.fn(), info: vi.fn() } as unknown as Logger
    return jsonProfile(
      createAppData((file) => join(folder, file)),
      log,
      'posix'
    ).origins.agents
  }

  it('bleiben verborgen, auch unterbrochen, ohne offene Umgebung und ohne Inbox (AGENT-8)', async () => {
    let release = (): void => undefined
    const held = new Promise<void>((resolve) => (release = resolve))
    const { agents, contributions, open, replies, seen } = setup({ held, remembered: stored() })
    contributions.windowOpened(root)
    await vi.waitFor(() => expect(seen).toHaveLength(1))
    // Gestoppt und in einem anderen Chat noch laufend, als die App endet: Das Journal nennt die erste nicht mehr.
    expect(agents.stop(root, { agent: SHIPPED_AGENT_ID, chat: 'c1', message })).toBe(true)
    await vi.waitFor(() => expect(replies).toHaveLength(1))
    open.push({ chat: 'c2', id: 'zwei', text: 'Und hier?' })
    contributions.windowOpened(root)
    await vi.waitFor(() => expect(seen).toHaveLength(2))
    const used = seen.map(({ args }) => args[args.indexOf('--session-id') + 1]!)
    agents.dispose()
    release()

    const { contributions: later } = setup({ remembered: stored(), inbox: false })
    expect([...(await later.ownSessions())].sort()).toEqual([...used].sort())
  })

  it('merkt keine, die ein anderer Prozess gerade hält, und meldet ein gescheitertes Speichern', () => {
    const add = vi.fn(() => ({ reason: 'storage' as const }))
    const log = { error: vi.fn() }
    const ownership = createSessionOwnership()
    const session = sid('aaaaaaaa-0000-4000-8000-000000000001')
    const other = ownership.reserve(session, 'test')!
    const contributions = createPluginContributions({ error: vi.fn() })
    const own = rememberedAgentSessions({ store: { ids: () => new Set(), add }, ownership, contributions, log })
    expect(own.ownership.reserve(session, 'test')).toBeUndefined()
    expect(add).not.toHaveBeenCalled()
    other.release(true)
    expect(own.ownership.reserve(session, 'test')).toBeDefined()
    expect(add).toHaveBeenCalledWith(session)
    expect(log.error).toHaveBeenCalledWith('agents.sessions', 'storage')
  })
})

describe('Namen der Journale', () => {
  const silent = { error: () => undefined }

  it('hängen am Geheimnis des Rechners, am Ordner und am Agenten', async () => {
    const key = memoryTokenFile()
    const name = await journalNames(key, silent)(root, 'assistant')
    expect(name).toMatch(/^[0-9a-f]{32}$/)
    expect(await journalNames(key, silent)(root, 'assistant')).toBe(name)
    expect(await journalNames(key, silent)(root, 'helper')).not.toBe(name)
    expect(await journalNames(memoryTokenFile(), silent)(root, 'assistant')).not.toBe(name)
  })

  it('gibt es nicht, wenn sich das Geheimnis nicht speichern lässt', async () => {
    const key = memoryTokenFile()
    key.failWrites = true
    expect(await journalNames(key, silent)(root, 'assistant')).toBeUndefined()
  })
  // AGENT-12: Ein neues Geheimnis gäbe allen Journalen einen neuen Namen, und begonnene Gedanken liefen noch einmal.
  it('lässt ein nicht lesbares Geheimnis stehen, nennt den Grund und nimmt es, sobald es sich lesen lässt', async () => {
    const key = memoryTokenFile('a'.repeat(64))
    const log = { error: vi.fn() }
    const names = journalNames(key, log)
    const before = await journalNames(key, silent)(root, 'assistant')

    key.failReads = true
    expect(await names(root, 'assistant')).toBeUndefined()
    expect(await names(root, 'assistant')).toBeUndefined()
    expect(key.writes).toEqual([])
    // Derselbe Grund steht einmal im Protokoll, nicht mit jedem Versuch.
    expect(log.error.mock.calls).toEqual([['agents.journal-key', 'unreadable']])

    key.failReads = false
    expect(await names(root, 'assistant')).toBe(before)
    expect(key.writes).toEqual([])
  })

  it('nennt im Protokoll den Fehlercode, wenn sich ein neues nicht schreiben lässt', async () => {
    const key = memoryTokenFile()
    key.failWrites = true
    const log = { error: vi.fn() }
    expect(await journalNames(key, log)(root, 'assistant')).toBeUndefined()
    expect(log.error.mock.calls).toEqual([['agents.journal-key', 'write-failed (ENOSPC)']])
  })

  it('nennt einen neuen Fehlercode, auch wenn der Grund gleich bleibt, und denselben nur einmal', async () => {
    const codes = ['ENOSPC', 'ENOSPC', 'EACCES']
    const key: McpTokenFile = {
      read: async () => undefined,
      write: async () => ({ reason: 'write-failed', code: codes.shift()! })
    }
    const log = { error: vi.fn() }
    const names = journalNames(key, log)
    for (let attempt = 0; attempt < 3; attempt++) await names(root, 'assistant')
    expect(log.error.mock.calls).toEqual([
      ['agents.journal-key', 'write-failed (ENOSPC)'],
      ['agents.journal-key', 'write-failed (EACCES)']
    ])
  })

  it.each([
    ['zu kurz', 'x'],
    ['leer', ''],
    ['kein Hex', 'g'.repeat(64)],
    ['zu lang', 'a'.repeat(65)]
  ])('nimmt ein beschädigtes Geheimnis nicht und ersetzt es nicht: %s', async (_name, content) => {
    const key = memoryTokenFile(content)
    const log = { error: vi.fn() }
    expect(await journalNames(key, log)(root, 'assistant')).toBeUndefined()
    expect(key.content).toBe(content)
    expect(log.error.mock.calls).toEqual([['agents.journal-key', 'malformed']])
  })
})
