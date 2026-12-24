/**
 * Die Interaktionsseiten als Operationen (agenten-zugriff/26): der echte Haupt-Teil am echten Tor, mit Tokens je
 * Session und der lokalen Tür. Je Operation die Hülle, der Besitz der Fragen (auch gespeicherter), das Warten mit
 * Abbruch und die Schalter der Erweiterung, der Umgebung und des Skills.
 */
import { describe, expect, it, vi } from 'vitest'
import * as v from 'valibot'
import { jsonSettings } from '@src/main/adapters/app-data/settings'
import {
  callerOfTokens,
  createAccessRegister,
  createAgentApiGate,
  createAgentDoor,
  createContributedOperations,
  createSessionTokens,
  sessionVariables
} from '@src/main/agent-api'
import { createPluginContributions } from '@src/main/ipc/plugins/contributions'
import { interactionsMain } from '@src/main/ipc/plugins/interactions'
import { switchMainPlugins } from '@src/main/ipc/plugins/switch'
import { createConnectionScopes } from '@src/main/page/connection-scope'
import { APP_FILES } from '@src/main/ports/app-data'
import { createSettings } from '@src/main/settings'
import { AGENT_TOKEN_VARIABLE } from '@src/shared/agent-api/caller-tokens'
import type { RunProvider } from '@src/shared/agent-api/caller'
import { doorListRequest, instructionsIn, offeredIn } from '@src/shared/agent-api/door-list'
import { doorReplyOfAsked, doorRequest } from '@src/shared/agent-api/door-frames'
import { agentApiReply, envelopeOf } from '@src/shared/agent-api/mcp-face'
import { absolutePath as at } from '@src/shared/brands'
import { DOC_PATHS } from '@src/shared/interactions/docs/paths'
import { INTERACTION_TOOLS } from '@src/shared/interactions/mcp'
import { interactionOperations } from '@src/shared/plugins/interactions/operations'
import { recordingEvents } from '@tests/fakes/event-sink'
import { fakeAppData, memoryAppData } from '@tests/fakes/app-data'
import { memoryAgentDoor } from '@tests/fakes/agent-door'
import { fakeInteractionPackages } from '@tests/fakes/interaction-packages'
import { fakePackageDrafts } from '@tests/fakes/package-drafts'
import { fakeLocalToolHost } from '@tests/fakes/local-tool-host'
import { memoryFiles } from '@tests/fakes/memory-files'
import { interactionProfileOf } from '@tests/fakes/interaction-profile'
import { sid } from '@tests/fakes/session-id'
import { codex as foreign } from '@tests/support/agent-api-example'
import { routeHarness } from '@tests/support/route-harness'

const P = at('/projekt')
const A = sid('11111111-1111-4111-8111-111111111111')
const B = sid('22222222-2222-4222-8222-222222222222')
const OLD_NAMES = new RegExp(`\\b(${INTERACTION_TOOLS.join('|')})\\b`)
const IDS = interactionOperations.map(({ id }) => id)
type Id = (typeof IDS)[number]

const content = {
  type: 'choice',
  question: 'Wer testet zuerst?',
  options: [
    { id: 'pilot', label: 'Pilot' },
    { id: 'all', label: 'Alle' }
  ]
}
const definition = {
  id: 'temperatur',
  version: 1,
  title: 'Temperatur',
  fields: [{ id: 'wert', type: 'number', label: 'Wert' }]
}

/** Der Haupt-Teil mit gespeicherten Dateien `files`; `/projekt` ist offen und eingeschaltet. */
function app({
  files = {} as Record<string, unknown>,
  choice = { enabled: true } as object | null,
  ports = {} as object
} = {}) {
  const memory = memoryAppData({ ...(choice && { [APP_FILES.interactionSettings]: { '/projekt': choice } }), ...files })
  const log = { error: vi.fn(), warn: vi.fn(), info: vi.fn() }
  const profile = interactionProfileOf(memory.appData, log, 'posix')
  const contributions = createPluginContributions({ error: vi.fn() })
  const settings = createSettings({ store: jsonSettings(fakeAppData()), broadcast: vi.fn(), log })
  const parts = {
    ports: { canonicalPath: async (path: string) => path, interactionsTool: () => fakeLocalToolHost(), ...ports },
    platform: { id: 'linux' },
    interactionProfile: profile,
    files: memoryFiles({}),
    appFiles: { file: (name: string) => `/profil/${name}` },
    log,
    registry: {
      environmentPages: () => [{ environment: { path: P } }],
      pages: () => [],
      environmentOf: () => ({ path: P })
    },
    opener: { recentEnvironments: () => [] },
    worktrees: { rootsOf: () => [] },
    scopes: createConnectionScopes(() => {}),
    settings,
    contributions
  } as unknown as Parameters<typeof interactionsMain.routes>[1]['core']
  const contributed = createContributedOperations()
  routeHarness((router) =>
    switchMainPlugins([interactionsMain], router, parts, log, { settings, contributions, operations: contributed })
  )
  const access = createAccessRegister({
    now: Date.now,
    timer: () => ({ dispose: () => undefined }),
    preGranted: () => ({}),
    events: recordingEvents(),
    platform: 'posix'
  })
  const check = vi.spyOn(access, 'check')
  const gate = createAgentApiGate({ operations: [], handlers: {}, access, contributed })
  const tokens = createSessionTokens(undefined, { canonical: async (path) => path, platform: 'posix' })
  const callerOf = ({ agentToken }: { agentToken?: string | undefined }) =>
    agentToken === 'fremd'
      ? { ...foreign, environment: P }
      : callerOfTokens({ sessions: tokens, clients: { recognize: () => undefined } }, { agentToken }, 'cli')
  /** Ein Lauf mit Token; ohne `provider` eine Session im Terminal. */
  function run(sessionId = A, provider: RunProvider | null = 'claude') {
    const issued = sessionVariables(tokens, () => P)({ cwd: P, sessionId, ...(provider && { provider }) })!
    const agentToken = issued.variables[AGENT_TOKEN_VARIABLE]!
    const answer = (operation: Id, input: object = {}, signal?: AbortSignal) =>
      gate.answer({ operation, caller: callerOf({ agentToken }), input, folder: P, signal })
    /** Eine gelungene Antwort, geprüft gegen das Schema, das `tools/list` nennt, und die Obergrenze. */
    async function value(operation: Id, input: object = {}): Promise<Record<string, unknown>> {
      const reply = agentApiReply(await answer(operation, input))
      const envelope = envelopeOf(interactionOperations.find(({ id }) => id === operation)!)
      expect(v.safeParse(envelope, reply.structured).success, operation).toBe(true)
      expect(reply.structured, operation).toMatchObject({ ok: true })
      return reply.structured['result'] as Record<string, unknown>
    }
    return { ...issued, agentToken, answer, value, seen: () => gate.available(callerOf({ agentToken })) }
  }
  async function door() {
    const pair = memoryAgentDoor()
    await pair.host.open(createAgentDoor({ gate, callerOf }))
    return pair.client
  }
  return { run, door, gate, settings, profile, check, callerOf, memory, log }
}

/** Womit ein Test etwas ausschaltet. */
type Switches = Pick<ReturnType<typeof app>, 'settings' | 'profile'>

describe('je Operation die Hülle, am echten Controller', () => {
  it('legt an, liest, ändert, schließt und holt das Ereignis; weitere Felder bleiben', async () => {
    const { value } = app().run()
    const created = await value('interactions.create', { requestKey: 'k1', content })
    expect(created).toMatchObject({ state: 'pending', cursor: 0, link: expect.stringMatching(/^minimap:/) })
    const { interactionId } = created
    expect(await value('interactions.wait', { interactionId, afterSequence: 0 })).toMatchObject({ interactionId })
    const update = { requestKey: 'u1', interactionId, baseVersion: 1, content: { ...content, question: 'Wer?' } }
    expect(await value('interactions.update', update)).toMatchObject({ version: 2, purpose: 'decision' })
    const { revision } = await value('interactions.state', { interactionId })
    expect(await value('interactions.list')).toMatchObject({ interactions: [{ interactionId }] })
    const close = { requestKey: 'c1', interactionId, revision, reason: 'cancelled' }
    expect(await value('interactions.close', close)).toMatchObject({ state: 'closed' })
    const page = await value('interactions.responses', { interactionId, afterSequence: 0 })
    expect(page).toMatchObject({ interactionId, events: [{ kind: 'closed', sequence: 1 }], cursor: 1 })
  })

  it('Vorlagen und eigene Komponenten; der Beispielaufruf nennt den neuen Namen', async () => {
    const { value } = app().run()
    const { templates } = (await value('interactions.templates')) as { templates: { id: string; version: number }[] }
    expect(templates.length).toBeGreaterThan(0)
    for (const { id, version } of templates) {
      const template = await value('interactions.template', { id, version })
      const { name, arguments: input } = template['call'] as { name: string; arguments: object }
      expect(name).toBe('interactions_create-from-template')
      expect(await value('interactions.create-from-template', input)).toMatchObject({ template: { id, version } })
    }
    expect(await value('interactions.templates', { kind: 'component' })).toEqual({ components: [] })
  })

  it('Fähigkeiten und jeder Abschnitt der Doku nennen nur die neuen Namen und passen in eine Antwort', async () => {
    const { value } = app().run()
    const able = await value('interactions.capabilities')
    expect(able).toMatchObject({ server: 'minimap', limits: { maxWaitMs: 30_000 } })
    expect(able['tools']).toContain('interactions_create')
    for (const path of DOC_PATHS) {
      const text = JSON.stringify(await value('interactions.docs', { path }))
      expect(text, path).not.toMatch(OLD_NAMES)
      expect(text, path).not.toContain('invalid_input')
    }
  })

  it('eine Ablehnung nennt Feld, Regel und Abschnitt, aus dem Schema wie aus dem Controller', async () => {
    const { answer } = app().run()
    await expect(answer('interactions.create', { requestKey: 'k1' })).resolves.toMatchObject({
      reason: 'invalid-input',
      detail: { path: '/content', rule: 'required' }
    })
    await expect(
      answer('interactions.create', { requestKey: 'k1', content: { ...content, options: [] } })
    ).resolves.toEqual({
      reason: 'invalid-input',
      detail: { path: '/content/options', rule: expect.any(String), docs: 'quick/choice' }
    })
    await expect(
      answer('interactions.define-component', {
        requestKey: 'd1',
        action: 'save',
        definition: { ...definition, version: 0 }
      })
    ).resolves.toMatchObject({ reason: 'invalid-input', detail: { docs: 'definitions' } })
    const custom = {
      type: 'custom',
      package: 'fragen',
      answer: 'frame',
      question: { id: 'q', options: content.options }
    }
    await expect(answer('interactions.create', { requestKey: 'k2', content: custom })).resolves.toEqual({
      reason: 'unsupported',
      detail: { path: '/content/answer' }
    })
    await expect(answer('interactions.state', { interactionId: 'fremd' })).resolves.toEqual({
      reason: 'unauthorized',
      detail: { path: '/interactionId' }
    })
  })
})

describe('Veröffentlichungsprüfung', () => {
  it('eine gesperrte Seite nennt check_failed mit dem ganzen Prüfbericht, eine geprüfte trägt ihn im Wert', async () => {
    const page = (more: string) =>
      `<meta name="viewport" content="width=device-width"><script>minimap.select('q', ['pilot'])</script>${more}`
    const packages = {
      gut: { 'index.html': page('') },
      fremd: { 'index.html': page('<img src="https://example.com/a.png">') }
    }
    const interactionPackages = () => ({ ...fakeInteractionPackages(), ...fakePackageDrafts(packages) })
    const { answer, value } = app({ ports: { interactionPackages } }).run()
    const custom = (name: string) => ({
      requestKey: name,
      content: { type: 'custom', package: name, question: { id: 'q', options: content.options } }
    })
    const refused = agentApiReply(await answer('interactions.create', custom('fremd')))
    expect(refused.structured).toMatchObject({
      ok: false,
      reason: 'check_failed',
      detail: { path: '/content', check: { findings: [{ check: 'resources', kind: 'foreign_resource' }] } }
    })
    expect(await value('interactions.create', custom('gut'))).toMatchObject({ check: { findings: [] } })
  })
})

describe('Aufrufer und Besitz', () => {
  it('eine Frage gehört ihrer Session: Eine andere und ein anderer Anbieter lesen sie nicht', async () => {
    const { run } = app()
    const mine = run()
    const { interactionId } = await mine.value('interactions.create', { requestKey: 'k1', content })
    for (const provider of ['claude', 'codex'] as const)
      await expect(run(B, provider).answer('interactions.state', { interactionId })).resolves.toMatchObject({
        reason: 'unauthorized'
      })
    // Der nächste Turn derselben Session, mit neuem Token.
    expect(await run().value('interactions.state', { interactionId })).toMatchObject({ interactionId })
    await expect(mine.answer('interactions.state', { interactionId })).resolves.toEqual({ reason: 'access-revoked' })
  })

  it.each(['claude', 'codex'] as const)(
    'findet nach dem Neustart die gespeicherte Frage des Besitzers %s:<Session> und denselben requestKey',
    async (provider) => {
      const first = app()
      const { interactionId } = await first.run(A, provider).value('interactions.create', { requestKey: 'k1', content })
      const stored = JSON.stringify(first.profile.questions((one, two) => one === two).load('/projekt'))
      expect(stored).toContain(`"principal":"${provider}"`)
      const again = app({ files: Object.fromEntries(first.memory.files) })
      const run = again.run(A, provider)
      expect(await run.value('interactions.state', { interactionId })).toMatchObject({ interactionId })
      expect(await run.value('interactions.create', { requestKey: 'k1', content })).toMatchObject({ interactionId })
    }
  )

  it('fremde Clients und Sessions im Terminal sehen keine und bekommen no-access, ohne Anfrage', async () => {
    const { run, gate, callerOf, check } = app()
    const terminal = run(B, null)
    expect(terminal.seen()).toEqual([])
    await expect(terminal.answer('interactions.list')).resolves.toEqual({ reason: 'no-access' })
    const caller = callerOf({ agentToken: 'fremd' })
    expect(gate.available(caller)).toEqual([])
    expect(gate.available({ reason: 'no-caller' })).toEqual([])
    expect(gate.available({ reason: 'access-revoked' })).toEqual([])
    await expect(gate.answer({ operation: 'interactions.list', caller, input: {} })).resolves.toEqual({
      reason: 'no-access'
    })
    expect(check).not.toHaveBeenCalled()
  })
})

describe('Warten über die lokale Tür', () => {
  async function waiting() {
    const given = app()
    const run = given.run()
    const door = await given.door()
    const { interactionId } = await run.value('interactions.create', { requestKey: 'k1', content })
    const ask = async (operation: Id, input: object, signal?: AbortSignal) => {
      const frame = doorRequest({ operation, input, tokens: { agent: run.agentToken }, folder: P })
      return doorReplyOfAsked(await door.ask(frame, { longestWaitMs: 30_000, ...(signal && { signal }) }))
    }
    const wait = (signal?: AbortSignal) =>
      ask('interactions.wait', { interactionId, afterSequence: 0, waitMs: 30_000 }, signal)
    const state = () => ask('interactions.state', { interactionId })
    return { ...given, run, wait, state }
  }

  it('hält andere Aufrufe derselben Session nicht auf und endet mit dem Abbruch des Clients', async () => {
    const { wait, state } = await waiting()
    const stop = new AbortController()
    const settled = vi.fn()
    const open = wait(stop.signal).finally(settled)
    await expect(state()).resolves.toMatchObject({ ok: true })
    expect(settled).not.toHaveBeenCalled()
    stop.abort()
    await expect(open).resolves.toMatchObject({ ok: false })
    await expect(state()).resolves.toMatchObject({ ok: true })
  })

  it('endet mit dem Lauf: access-revoked', async () => {
    const { wait, state, run } = await waiting()
    const open = wait()
    await state()
    run.end()
    await expect(open).resolves.toMatchObject({ ok: false, reason: 'access-revoked' })
  })

  it.each([
    ['die Erweiterung', (given: Switches) => given.settings.set('pluginSwitches', { interactions: 'off' })],
    ['die Umgebung', (given: Switches) => void given.profile.settings.update('/projekt', () => ({ enabled: false }))]
  ])('geht %s aus, endet es mit extension-off, und die Operationen fallen weg', async (_name, turnOff) => {
    const given = await waiting()
    expect(given.run.seen().map(({ id }) => id)).toEqual(IDS)
    const open = given.wait()
    await given.state()
    turnOff(given)
    await expect(open).resolves.toMatchObject({ ok: false, reason: 'extension-off' })
    expect(given.run.seen()).toEqual([])
  })
})

describe('Wahl je Umgebung und Skill', () => {
  it('ohne Wahl gilt die Vorgabe; jede Änderung meldet das Tor', () => {
    const { run, gate, settings, profile } = app({ choice: null })
    const { seen } = run()
    const changed = vi.fn()
    gate.onAvailableChange(changed)
    expect(seen()).toEqual([])
    settings.set('interactionsDefault', true)
    expect(changed).toHaveBeenCalledTimes(1)
    expect(seen()).toHaveLength(13)
    profile.settings.update('/projekt', () => ({ enabled: false }))
    expect(changed).toHaveBeenCalledTimes(2)
    expect(seen()).toEqual([])
  })

  it('die Anweisung nennt den Skill nur, wenn er an ist und die Erweiterung für den Ordner', async () => {
    const given = app()
    const door = await given.door()
    const told = async (agent: string) => {
      const reply = doorReplyOfAsked(await door.ask(doorListRequest({ agent })))
      return { instructions: instructionsIn(reply), operations: offeredIn(reply)?.length }
    }
    const { agentToken } = given.run()
    expect(await told(agentToken)).toEqual({ instructions: undefined, operations: 13 })
    given.settings.set('interactionsSkill', true)
    const { instructions } = await told(agentToken)
    expect(instructions).toContain('skill minimap-interactions')
    expect(instructions).toContain('interactions_docs {"path":"skill"}')
    expect(await told('fremd')).toEqual({ instructions: undefined, operations: 0 })
    given.profile.settings.update('/projekt', () => ({ enabled: false }))
    expect(await told(agentToken)).toEqual({ instructions: undefined, operations: 0 })
  })
})
