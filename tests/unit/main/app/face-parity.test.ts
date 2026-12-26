/**
 * Dieselbe Antwort über alle Zugänge der Agenten-API (studio-ecs/35): Tor, CLI `minimap` und der Server `minimap` über
 * HTTP und stdio, mit echten Tokens, echtem Register und dem echten Katalog. `examples` verlangt je Operation des Kerns
 * eine Eingabe; eine neue ohne Beispiel scheitert beim Übersetzen. Die Operationen der Interaktionsseiten prüft ihre
 * Erweiterung selbst. Fenster gibt es nur, wo ein Test eines öffnet.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { jsonStudio } from '@src/main/adapters/app-data/studio-profile'
import { sha256OfText } from '@src/main/adapters/node-hash'
import { workflowDefaults } from '@src/main/workflow/config-store'
import { serializeTemplate } from '@src/shared/workflow/templates'
import {
  agentApiHandlers,
  createAccessRegister,
  createAgentApiGate,
  createClientTokens,
  createSessionTokens,
  type AgentApiGate
} from '@src/main/agent-api'
import type { EnvironmentFiles } from '@src/main/ports/environment-files'
import { createEcsModel } from '@src/main/studio'
import type { GrantLevel } from '@src/shared/agent-api/access'
import { SESSION_AGENT_ID } from '@src/shared/agent-api/caller-tokens'
import {
  AGENT_API_VERSION,
  findOperation,
  isCall,
  traitsOf,
  type AgentCall
} from '@src/shared/agent-api/define-operation'
import { KERNEL_OPERATIONS, type KernelOperations } from '@src/shared/agent-api/kernel-operations'
import { absolutePath } from '@src/shared/brands'
import { recordMarking } from '@src/shared/studio/marking-replay'
import { boardParts, boardServicesOver, servicesOf } from '@tests/fakes/agent-board'
import { kitService } from '@tests/fakes/project-kit'
import { memoryAppData } from '@tests/fakes/app-data'
import { oneProposal } from '@tests/fakes/autopilot-proposals'
import { memoryClientTokenFile } from '@tests/fakes/client-tokens'
import { windowlessCore } from '@tests/fakes/core-status'
import { recordingEvents } from '@tests/fakes/event-sink'
import { memoryFiles } from '@tests/fakes/memory-files'
import { ASSET_ID, reviewedTicket } from '@tests/support/reviewed-ticket'
import { runServiceOver } from '@tests/support/run-services'
import { workflowProject } from '@tests/support/workflow-project'
import { sid } from '@tests/fakes/session-id'
import { fakeViewWindows } from '@tests/fakes/views'
import { fakeWindowCapture } from '@tests/fakes/window-capture'
import {
  allRefuse,
  FACES,
  facesOfOperation,
  facesOver,
  flagsOf,
  refused,
  type Input
} from '@tests/support/agent-api-faces'

/** Nur Aufrufe; die Ströme prüft `board-streams.test.ts`. */
type Id = Extract<KernelOperations[number], AgentCall>['id']
const CALLS = KERNEL_OPERATIONS.flatMap((one) => (isCall(one) ? [one] : []))

const U = absolutePath('/u')
const TICKET = '.scratch/alpha/issues/01-a.md'
/** Ein Ticket, dessen Prüfung gespeichert ist (workflow-board/79). */
const REVIEWED = reviewedTicket('.scratch/beta/issues/07-geprueft.md', 'Geprüft')
/** Ein Projekt mit einem Entwurf und seiner Fassung (workflow-board/73). */
const WORKFLOWS = await workflowProject('Prüfen')
/** Genug eines PNG, damit der Leser es als Bild erkennt. */
const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13])
/** Ein Ticket mit Kriterien, das zweite lässt sich schließen (workflow-board/72). */
const OPEN = '# 02: B\n\n**Status:** ready-for-agent\n\n## Abnahmekriterien\n\n- [ ] a\n'
const DONE = OPEN.replace('[ ]', '[x]')
const CHANGED = { ticket: TICKET, revision: sha256OfText('# A') }
const CRITERIA = { ticket: '.scratch/alpha/issues/02-b.md', revision: sha256OfText(OPEN) }
const CLOSABLE = { ticket: '.scratch/alpha/issues/03-c.md', revision: sha256OfText(DONE) }
/** Die lokale Konfiguration und eine Vorlage des Projekts (workflow-board/81). */
const CONFIG = workflowDefaults('de')
const TEMPLATE = { name: 'Neu', description: '', entries: ['ticket'], defaults: [], prompt: 'Text' }
const OWN_TEMPLATE = serializeTemplate({ ...TEMPLATE, name: 'Eigen', entries: ['ticket'] })
const BUG = { actual: 'Leer', expected: 'Voll', steps: '' }
const IMAGE = { type: 'image/png', data: Buffer.from(PNG).toString('base64') }
const probe = { top: 95, second: null, keyed: true }
const model = { id: 'studio:model' }
/** Eine aufgezeichnete Entscheidung, wie das Studio sie ausgibt. */
const recorded = recordMarking([95, 64, true], 30)
const record = 'value' in recorded ? recorded.value : ''
const examples: Record<Id, readonly [Input, ...Input[]]> = {
  'view.windows': [{}],
  'view.show': [{}, { window: 'window-1' }],
  'view.capture': [{}],
  'open.view': [{ view: 'grid' }, { view: 'board', feature: 'alpha' }],
  'open.file': [{ file: 'README.md', line: 2 }],
  'open.session': [{ session: sid('s1') }],
  'open.ticket': [{ ticket: TICKET }],
  'go.back': [{}],
  'view.highlight': [{ file: 'README.md', line: 2 }, { ticket: TICKET }],
  'ecs.list': [{}, { version: 1 }],
  'ecs.inspect': [{}, { id: 'studio:candidate' }, model],
  'ecs.edit': [{ expected: null, gap: 32 }],
  'ecs.simulate': [probe, { ...probe, second: 64, keyed: false }],
  'ecs.explain': [{ ...probe, second: 64 }],
  'ecs.replay': [{ record }],
  'autopilots.events': [{}],
  'autopilots.list': [{}],
  'autopilots.propose': [
    { name: 'Prüfen', template: 'pruefen' },
    { name: 'Prüfen', workflow: 'pruefen', trigger: { event: 'ticket.moved', where: { to: 'done' } }, parallel: 2 }
  ],
  'autopilots.withdraw': [{ proposal: 'vorschlag-1' }],
  'core.status': [{}],
  'catalog.list': [{}],
  'catalog.describe': [{ operation: 'view.show' }, { operation: 'catalog.describe' }],
  'board.show': [{}, { feature: 'alpha' }],
  // Ohne Feature (`null`) geht an der CLI nur als JSON, nicht als Flag; das prüft `board-create-parity.test.ts`.
  'board.create-ticket': [
    { feature: 'alpha', title: 'Zwei', type: 'task', description: 'Etwas.' },
    { feature: 'alpha', title: 'Fehler', type: 'bug', description: 'Leer', bug: BUG, images: [IMAGE] }
  ],
  'board.move-ticket': [
    { ticket: TICKET, revision: sha256OfText('# A'), column: 'build' },
    { ticket: TICKET, revision: sha256OfText('# A'), status: 'ready-for-agent' }
  ],
  'board.check-root': [{ root: '.scratch' }, { root: 'fehlt' }],
  'board.ticket-image': [{ ticket: TICKET, src: 'assets/01-a-1.png' }],
  'board.plan-templates': [{ origin: 'repo' }],
  'board.check-files': [{ paths: ['README.md', 'fehlt.md'] }],
  'board.feature-plans': [{ feature: 'alpha' }],
  'board.review-history': [{}],
  'board.point-evidence': [{ ticket: TICKET }],
  'board.point-asset': [{ ticket: REVIEWED.path, id: ASSET_ID }],
  'board.extra-choices': [{ ticket: TICKET, worktree: '/tree', head: 'a', assignment: 'h' }],
  'board.return-history': [{ ticket: TICKET }],
  'board.recheck-files': [{ ticket: TICKET, id: '4b1d5f0e-3c1a-4d52-9d3e-0a6f2f6f9f10', head: 'a' }],
  'board.independent-review': [{ ticket: TICKET }],
  'board.runbook': [{ ticket: TICKET }],
  'board.review-notes': [{ ticket: TICKET }],
  'board.review-design': [{ ticket: TICKET }],
  'board.assignment': [{ ticket: REVIEWED.path }],
  'board.check-criterion': [{ ...CRITERIA, index: 0, label: 'a', checked: true }],
  'board.remove-criterion': [{ ...CRITERIA, index: 0, label: 'a' }],
  'board.plan-criterion': [{ ...CRITERIA, index: 0, label: 'a', plan: null }],
  'board.add-criterion': [{ ...CRITERIA, label: 'Neu' }],
  'board.resolve-ticket': [CLOSABLE],
  'board.reopen-ticket': [{ ...CHANGED }],
  'board.archive-ticket': [{ ...CHANGED }],
  'board.restore-ticket': [{ ...CHANGED }],
  'board.add-reference': [{ ...CHANGED, path: 'README.md' }],
  'board.remove-reference': [{ ...CHANGED, path: 'README.md' }],
  'board.link-session': [{ ...CHANGED, session: 's1' }],
  'board.unlink-session': [{ ...CHANGED, sessions: ['s1'] }],
  'board.set-status': [{ ...CHANGED, status: 'wontfix' }],
  'board.create-feature': [{ feature: 'neu', title: 'Neu', description: 'Neu' }],
  'board.edit-feature': [{ feature: 'alpha', revision: '', title: 'Alpha', description: 'Neu' }],
  'board.assign-epic': [{ epic: 'welt', features: [{ feature: 'alpha', revision: '' }] }],
  'board.sunset-feature': [{ feature: 'alpha' }],
  'board.revive-feature': [{ feature: 'alpha' }],
  'board.link-feature-session': [{ feature: 'alpha', session: 's1' }],
  'board.unlink-feature-session': [{ feature: 'alpha', sessions: ['s1'] }],
  'board.link-epic-session': [{ epic: 'welt', session: 's1' }],
  'board.set-review-history': [{ enabled: true }],
  // Im Profil steht noch kein Eintrag: Das ist der Stand davor.
  'board.save-config': [{ config: { ...CONFIG, root: 'docs' }, revision: sha256OfText('null') }],
  'board.store-config-in-repo': [{}],
  'board.save-template': [{ id: 'neu', template: TEMPLATE }],
  'board.delete-template': [{ id: 'eigen', revision: sha256OfText(OWN_TEMPLATE) }],
  'board.seed-templates': [{}],
  'board.save-local-template': [{ id: 'neu', template: TEMPLATE }],
  'board.delete-local-template': [{ id: 'eigen', revision: 'a' }],
  'board.seed-local-templates': [{}],
  'workflows.list': [{}],
  'workflows.open': [{ file: WORKFLOWS.draft }, { file: WORKFLOWS.published }],
  'workflows.version': [{ id: WORKFLOWS.id, version: '1' }],
  'workflows.inspect': [{ text: WORKFLOWS.xml }],
  'workflows.export-file': [
    { file: WORKFLOWS.draft, revision: WORKFLOWS.revision, personal: false, format: 'markdown' }
  ],
  'workflows.skill-state': [{ id: WORKFLOWS.id, version: '1' }],
  'workflows.startable-agents': [{}],
  'workflows.effect-plan': [{ id: WORKFLOWS.id, version: '1', file: WORKFLOWS.published }],
  'workflows.run-basis': [{ runId: 'lauf', head: 'a'.repeat(40) }],
  'workflows.grant': [{ right: { kind: 'interceptor', runId: 'lauf', sequence: 1, interceptor: 'wache' } }],
  'workflows.revoke': [{ file: WORKFLOWS.published }],
  'workflows.save-secret': [{ name: 'registry', value: 'geheim' }],
  'workflows.activate': [{ plan: { id: 'review', version: '1', file: 'Review.bpmn', permissions: [] }, values: {} }],
  'workflows.start': [{ id: 'review', version: '1', file: 'Review.bpmn', values: { go: true } }],
  'workflows.repeat': [
    { path: '.scratch/a/issues/01-a.md', hash: 'h', index: 0, head: 'a'.repeat(40), id: 'review', version: '1' }
  ],
  'workflows.test-service': [
    { id: 'review', version: '1', file: 'Review.bpmn', nodeId: 'eins', runId: 'probe', confirmed: true }
  ],
  'workflows.deactivate': [{ file: 'Review.bpmn' }],
  'workflows.catch-up': [{ file: 'Review.bpmn', next: 1, decision: 'latest' }],
  'workflows.pause': [{ runId: 'lauf', sequence: 1 }],
  'workflows.resume': [{ runId: 'lauf', sequence: 1 }],
  'workflows.stop': [{ runId: 'lauf', sequence: 1 }],
  'workflows.cancel': [{ runId: 'lauf', sequence: 1 }],
  'workflows.restart': [{ runId: 'lauf', sequence: 1 }],
  'workflows.fork': [{ runId: 'lauf', sequence: 1 }],
  'workflows.compensate': [{ runId: 'lauf', sequence: 1, targetId: 'zurueck' }],
  'workflows.answer': [{ runId: 'lauf', sequence: 1, invocationId: 1, questionId: 'frage', answer: 'accept' }],
  'workflows.retry': [{ runId: 'lauf', sequence: 1, invocationId: 1 }],
  'workflows.reconcile': [{ runId: 'lauf', sequence: 1, invocationId: 1, outcome: 'completed' }],
  'workflows.intercept': [{ runId: 'lauf', sequence: 1, skip: 'wache' }],
  'access.journal': [{ limit: 5 }],
  'access.grant': [{ holder: { kind: 'client', clientId: 'codex' }, level: 'control', duration: '1h' }],
  'access.pre-grant': [{ holder: { kind: 'agent', agentId: 'minimap' }, level: 'control' }],
  'client-tokens.create': [{ name: 'Zweites' }],
  'client-tokens.revoke': [{ clientId: 'codex' }],
  'project-kit.status': [{}],
  'project-kit.preview': [{ action: 'write' }],
  'project-kit.write': [{ token: 'a'.repeat(64), replace: false }],
  'project-kit.remove': [{ token: 'a'.repeat(64), replace: false }]
}
/**
 * Die Workflow-Läufe, deren Dienst jeden Start annimmt: Hier zählt, dass jeder Zugang denselben Wert weitergibt. Was dabei
 * wirklich geschieht, prüfen `workflow-starts.test.ts` und seine Nachbarn.
 */
function begunRuns(files: EnvironmentFiles): ReturnType<typeof runServiceOver> {
  const { workflowRuns } = runServiceOver(files)
  const begun = async () => ({ runId: 'lauf' })
  const done = async () => ({ ok: true as const })
  return {
    workflowRuns: {
      fromOpening: true,
      create(environment) {
        const shared = workflowRuns.create(environment)
        return {
          ...shared,
          for: (caller) => ({
            ...shared.for(caller),
            ...{ isOpen: () => true, start: begun, repeat: begun, testService: begun, catchUp: done, control: begun }
          })
        }
      }
    }
  }
}
const cases = CALLS.flatMap(({ id }) => examples[id].map((input) => [id, input] as const))
/** Nur für den Menschen (agenten-zugriff/44): Über diese Zugänge antwortet sie nie mit einem Wert. */
const forHumans = (id: Id): boolean => CALLS.some((operation) => operation.id === id && traitsOf(operation).humanOnly)
const answered = cases.filter(([id]) => !forHumans(id))

const ending: (() => unknown)[] = []
// Der Auftrag von jetzt nennt seine Zeit; für zwei gleiche Antworten steht die Uhr.
beforeEach(() => void vi.useFakeTimers({ toFake: ['Date'], now: 1_000 }))
afterEach(async () => {
  for (const end of ending.splice(0).reverse()) await end()
  vi.useRealTimers()
})

/** Eine App mit dem Tor des Kerns und seinen vier Zugängen. */
async function setup() {
  const windows = fakeViewWindows()
  const access = createAccessRegister({
    now: () => 1_000,
    timer: () => ({ dispose: () => {} }),
    events: recordingEvents(),
    platform: 'posix',
    preGranted: () => ({})
  })
  const sessions = createSessionTokens()
  const clients = createClientTokens({
    file: memoryClientTokenFile(),
    endAllOf: (holder) => access.endAllOf(holder),
    now: () => 1_000
  })
  await clients.load()
  const ecsModel = createEcsModel(memoryFiles({}), jsonStudio(memoryAppData().appData))
  const files = memoryFiles({
    ...{
      'README.md': 'a',
      [TICKET]: '# A',
      [CRITERIA.ticket]: OPEN,
      [CLOSABLE.ticket]: DONE,
      '.scratch/alpha/issues/assets/01-a-1.png': PNG,
      '.minimap/templates/eigen.md': OWN_TEMPLATE
    },
    ...REVIEWED.files,
    ...WORKFLOWS.files
  })
  const board = boardParts(files)
  REVIEWED.save(board.reviewProfile, U)
  const gate: AgentApiGate = createAgentApiGate({
    operations: KERNEL_OPERATIONS,
    handlers: agentApiHandlers({
      views: windows.views,
      capture: fakeWindowCapture({ 1: { width: 40, height: 20, scale: 1 } }).capture,
      ecsModel: () => ecsModel,
      autopilots: oneProposal('vorschlag-1'),
      core: windowlessCore(() => access.current()),
      catalog: { available: (caller) => gate.available(caller) },
      steering: { steer: async () => 'shown' },
      files,
      services: servicesOf({
        ...boardServicesOver(board),
        ...begunRuns(files),
        projectKit: kitService(files)
      }),
      nameOf: () => 'Codex',
      now: () => new Date('2026-12-25T10:00:00Z')
    }),
    access
  })
  const { cli, facesOf } = await facesOver(gate, { sessions, clients }, U, ending)

  async function client(level?: GrantLevel) {
    const created = await clients.create('Codex', U)
    if ('reason' in created) throw new Error(created.reason)
    const { clientId } = created.entry
    if (level) access.grant({ kind: 'client', clientId }, U, level)
    return { clientId, token: created.token, faces: await facesOf({ clientToken: created.token }) }
  }

  const openWindow = () =>
    windows.views.changed(windows.open(1, U, { focused: true }), {
      subject: { kind: 'file', entry: 'README.md', line: 2 },
      included: true
    })
  return { access, cli, client, clients, ecsModel, facesOf, openWindow, sessions }
}

describe('Parität über Tor, CLI, HTTP-MCP und stdio-MCP', () => {
  it.each(answered)('%s %j: derselbe Wert für denselben Aufrufer', async (id, input) => {
    const answers = await Promise.all(
      facesOfOperation(id).map(async (face) => {
        // Je Zugang eine frische App: Auch eine schreibende Operation trifft überall denselben Stand.
        const app = await setup()
        app.openWindow()
        return (await app.client('control')).faces[face](id, input)
      })
    )
    expect(answers[0]).toMatchObject({ apiVersion: AGENT_API_VERSION, ok: true })
    for (const [at, face] of facesOfOperation(id).entries()) expect(answers[at], face).toEqual(answers[0])
  })

  it.each(answered)('%s %j: als JSON-Argument dieselbe Antwort wie mit Flags', async (id, input) => {
    const image = CALLS.some((operation) => operation.id === id && operation.image)
    const fixed = [...(image ? ['--out', 'blick.png'] : []), '--json']
    const answers = await Promise.all(
      [flagsOf(input), [JSON.stringify(input)]].map(async (said) => {
        const app = await setup()
        app.openWindow()
        const { token } = await app.client('control')
        return app.cli([...id.split('.'), ...said, ...fixed], { MINIMAP_CLIENT_TOKEN: token })
      })
    )
    expect(answers[0]).toMatchObject({ exitCode: 0 })
    expect(answers[1]).toEqual(answers[0])
  })

  it.each(cases)('%s %j: ohne Zugriff überall sofort derselbe Grund, ohne ein Fenster', async (id, input) => {
    const app = await setup()
    const quiet = findOperation(CALLS, id)?.asksForAccess === false ? 'no-access' : 'access-pending'
    await allRefuse((await app.client()).faces, id, input, forHumans(id) ? 'human-only' : quiet)
  })

  it.each(cases.filter(([id]) => forHumans(id)))(
    '%s %j: nur der Mensch, überall human-only mit jeder Stufe',
    async (id, input) => {
      const app = await setup()
      for (const level of ['view', 'see', 'control'] as const)
        await allRefuse((await app.client(level)).faces, id, input, 'human-only')
      expect(app.access.overview(U).requests).toEqual([])
    }
  )

  it('eine Session von Minimap bekommt mit ihrem Token überall dieselben Werte', async () => {
    const app = await setup()
    const { token } = app.sessions.issue({ agentId: SESSION_AGENT_ID, environment: U, sessionId: sid('s1') })
    const faces = await app.facesOf({ agentToken: token })
    for (const id of ['ecs.list', 'ecs.simulate'] as const) {
      const input = examples[id][0]
      const first = await faces.gate(id, input)
      expect(first).toMatchObject({ ok: true })
      for (const face of FACES) expect(await faces[face](id, input), `${face} ${id}`).toEqual(first)
    }
    await allRefuse(faces, 'ecs.inspect', model, 'access-pending')
  })
})

describe('Rechte und Widerruf über alle Zugänge', () => {
  it('zwei Clients: „Ansicht“ und „Sehen“ ändern nichts, „Steuern“ ändert, und beide lesen danach dasselbe', async () => {
    const app = await setup()
    const viewer = await app.client('view')
    const reader = await app.client('see')
    const writer = await app.client('control')
    const order = { expected: null, gap: 32 }
    await allRefuse(viewer.faces, 'ecs.edit', order, 'access-pending')
    await allRefuse(viewer.faces, 'ecs.inspect', model, 'access-pending')
    await allRefuse(reader.faces, 'ecs.edit', order, 'access-pending')
    expect(await app.ecsModel.read(U)).toMatchObject({ expected: null })
    expect(await writer.faces.cli('ecs.edit', order)).toMatchObject({ ok: true, result: { changed: true } })
    await allRefuse(writer.faces, 'ecs.edit', order, 'revision-changed')
    for (const face of FACES) {
      const read = await reader.faces[face]('ecs.inspect', model)
      expect(read, face).toEqual(await writer.faces.gate('ecs.inspect', model))
      expect(read, face).toMatchObject({ result: { model: { copy: { gap: 32 } } } })
    }
  })

  it('minimap token gibt es nur als Rahmen der Tür: Über Tor, HTTP und stdio ist er keine Operation (agenten-zugriff/35)', async () => {
    const app = await setup()
    const { clientId, faces } = await app.client('control')
    const inputs = {
      'token.create': { name: 'Zweites', folder: U },
      'token.list': {},
      'token.revoke': { client: clientId },
      'token.grant': { client: clientId }
    }
    for (const [id, input] of Object.entries(inputs))
      for (const face of ['gate', 'http', 'stdio'] as const)
        expect(await faces[face](id, input), `${face} ${id}`).toEqual(refused('unknown-operation'))
    expect(app.clients.list().map((entry) => entry.clientId)).toEqual([clientId])
  })

  it('Widerruf zwischen Abfrage und Aktion: offene Verbindungen bekommen no-caller, geschrieben wird nichts', async () => {
    const app = await setup()
    const { clientId, faces } = await app.client('control')
    const other = await app.client('see')
    for (const face of FACES) expect(await faces[face]('ecs.inspect', model), face).toMatchObject({ ok: true })
    await app.clients.revoke(clientId)
    await allRefuse(faces, 'ecs.edit', { expected: null, gap: 32 }, 'no-caller')
    await allRefuse(faces, 'ecs.list', {}, 'no-caller')
    expect(await app.ecsModel.read(U)).toMatchObject({ expected: null })
    expect(await other.faces.http('ecs.inspect', model)).toMatchObject({ ok: true })
  })

  it('endet die Session, antworten alle Zugänge ihres Tokens access-revoked', async () => {
    const app = await setup()
    const issued = app.sessions.issue({ agentId: SESSION_AGENT_ID, environment: U, sessionId: sid('s1') })
    const faces = await app.facesOf({ agentToken: issued.token })
    expect(await faces.stdio('ecs.list', {})).toMatchObject({ ok: true })
    issued.end()
    await allRefuse(faces, 'ecs.list', {}, 'access-revoked')
  })
})

describe('minimap ecs auf der Kommandozeile', () => {
  it('mit Token antwortet das Tor, auch ohne --json; Gründe mit Exitcode ihrer Klasse', async () => {
    const app = await setup()
    const { token } = await app.client()
    const env = { MINIMAP_CLIENT_TOKEN: token }
    expect(await app.cli(['ecs', 'inspect'], env)).toMatchObject({
      stdout: '',
      stderr:
        'Zugriff angefragt: im Terminal von „minimap serve“ antworten oder Projekt in Minimap öffnen und dort unter „Zugriff erteilen“ antworten (access-pending)\n',
      exitCode: 3
    })
    expect(await app.cli(['ecs', 'edit', '--json'], env)).toEqual({
      stdout: `${JSON.stringify(refused('invalid-input'))}\n`,
      stderr: '',
      exitCode: 2
    })
  })

  it('Flags fragen auch ohne Token das Tor', async () => {
    const app = await setup()
    expect(await app.cli(['ecs', 'inspect', '--id', 'studio:model', '--json'], {})).toEqual({
      stdout: `${JSON.stringify(refused('no-caller'))}\n`,
      stderr: '',
      exitCode: 3
    })
    expect((await app.cli(['ecs', 'edit', '--help'], {})).stdout).toContain('--expected <json> --gap <integer>')
  })

  it('ein JSON-Argument, explain und replay gehen durchs Tor: gleiche Rechte, gleiche Wirkung', async () => {
    const app = await setup()
    const viewer = { MINIMAP_CLIENT_TOKEN: (await app.client('view')).token }
    const writer = { MINIMAP_CLIENT_TOKEN: (await app.client('control')).token }
    const edit = ['ecs', 'edit', '{"expected":null,"gap":32}']
    for (const args of [
      ['ecs', 'list'],
      ['ecs', 'inspect', '{}'],
      ['ecs', 'explain', JSON.stringify(probe)],
      ['ecs', 'replay', JSON.stringify({ record })]
    ]) {
      expect(await app.cli(args, {}), args.join(' ')).toMatchObject({ stdout: '', exitCode: 3 })
    }
    expect(await app.cli(['ecs', 'explain', JSON.stringify(probe)], viewer)).toMatchObject({ exitCode: 0 })
    expect(await app.cli(edit, viewer)).toMatchObject({
      stderr:
        'Zugriff angefragt: im Terminal von „minimap serve“ antworten oder Projekt in Minimap öffnen und dort unter „Zugriff erteilen“ antworten (access-pending)\n',
      exitCode: 3
    })
    expect(await app.ecsModel.read(U)).toMatchObject({ expected: null })
    expect(await app.cli(edit, writer)).toMatchObject({ exitCode: 0 })
    expect(await app.ecsModel.read(U)).toMatchObject({ model: { copy: { gap: 32 } } })
    expect(await app.cli(edit, writer)).toMatchObject({ stderr: 'Konflikt (revision-changed)\n', exitCode: 6 })
  })

  it('eine Aufzeichnung, die nicht mehr stimmt, ist record-mismatch, Exitcode 1', async () => {
    const app = await setup()
    const { token } = await app.client('view')
    const changed = JSON.parse(record) as { expected: object }
    const other = JSON.stringify({ ...changed, expected: { rule: 'anders', decision: 'missing' } })
    const args = ['ecs', 'replay', JSON.stringify({ record: other }), '--json']
    expect(await app.cli(args, { MINIMAP_CLIENT_TOKEN: token })).toEqual({
      stdout: `${JSON.stringify(refused('record-mismatch'))}\n`,
      stderr: '',
      exitCode: 1
    })
  })
})
