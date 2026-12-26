/**
 * Die Operationen der Agenten-API und die Methoden der API v1 in den Welten der Probe (agenten-zugriff/65): das echte Tor
 * mit den echten Handlern, darunter nur Dateien der Welt. Zu jeder Operation steht hier ihre Angabe; die Namen liest der
 * Regeltest aus Katalog und Vertrag.
 */
import * as v from 'valibot'
import { expect, vi } from 'vitest'
import { jsonExtensions } from '../../src/main/adapters/app-data/extension-profile'
import {
  agentApiHandlers,
  createAgentApiGate,
  createGrantJournal,
  type AgentApiHandlerParts
} from '../../src/main/agent-api'
import { routeExtensionApi, type ExtensionApiParts } from '../../src/main/ipc/routes/extension-api'
import type { EnvironmentFiles } from '../../src/main/ports/environment-files'
import { createEcsModel } from '../../src/main/studio'
import { createAutopilotProposals, createWorkflowLibrary } from '../../src/main/workflows'
import { catalogue } from './data-folder-catalogue'
import { holderOf, type Caller } from '../../src/shared/agent-api/caller'
import type { SteerAction } from '../../src/shared/agent-api/steering'
import { KERNEL_OPERATIONS } from '../../src/shared/agent-api/kernel-operations'
import { absolutePath, childEntry, ROOT_ENTRY, type AbsolutePath } from '../../src/shared/brands'
import { extensionApi } from '../../src/shared/contract/extension-api'
import { readTicket } from '../../src/shared/workflow/markdown'
import type { Connection } from '../../src/main/ports/connection'
import { recordMarking } from '../../src/shared/studio/marking-replay'
import { checkoutState } from '../../src/shared/git/checkout-ids'
import { CHECKOUT_STATES, UPSTREAM_STATES } from '../../src/shared/git/checkout-facts'
import { sinkWithFeed } from '../fakes/event-feed'
import { memoryAppData } from '../fakes/app-data'
import { fakeConnection, fakePage } from '../fakes/connection'
import { windowlessCore } from '../fakes/core-status'
import { memoryGrantJournalFile } from '../fakes/grant-journal'
import { memoryFiles } from '../fakes/memory-files'
import { sid } from '../fakes/session-id'
import { fakeViewWindows } from '../fakes/views'
import { fakeWindowCapture } from '../fakes/window-capture'
import { workflowStores } from '../fakes/workflow-profile'
import { SECRET_NAME, SECRET_TEXT, type DataFolderWorld } from './data-folder-world'
import { boardParts, boardPartsAt, boardServicesOver, servicesOf, servicesOver } from '../fakes/agent-board'
import { firstOf } from '../support/stream-reader'
import { isStream } from '../../src/shared/agent-api/define-operation'
import { codex, ownAgent } from '../support/agent-api-example'
import { done, workflow } from '../support/autopilot-world'
import { located } from './data-folder-events'
import { PROJECT_KIT_ROWS } from './data-folder-kit'
import type { ProbeEntry } from './data-folder-probe'
import { routeHarness } from '../support/route-harness'

/** Die Aufrufer, die das Tor kennt. */
const GATE_CALLERS = ['minimap-agent', 'external'] as const
/** Was fest an seinem Ort in der Umgebung liegt, ist über dem Datenordner nur mit einem Verweis darin. */
const FIXED_PLACE = ['inside', 'link'] as const
/** Der Bibliothek der Workflows genügt schon ein Verweis zum Ablehnen; dort belegt die Lage nichts über den Datenordner. */
const NO_LINKS = ['inside'] as const

/** Sagt der Probe, dass ein Aufruf gelang, dessen Antwort keinen Namen nennt. */
export const succeeded = (answer: unknown): string => {
  const failed = typeof answer === 'object' && answer !== null && ('reason' in answer || 'refused' in answer)
  return failed ? '' : SECRET_NAME
}

interface GateWorld {
  environment: AbsolutePath
  files: EnvironmentFiles
}

/** Das Tor über Dateien der Welt; ein offenes Fenster der Umgebung nimmt jede Aktion an, `shown` hält sie fest. */
export function gateOver({ environment, files }: GateWorld, more: Partial<AgentApiHandlerParts> = {}) {
  const view = fakeViewWindows()
  view.views.changed(view.open(1, environment, { focused: true }), {
    subject: { kind: 'grid', counts: {} },
    included: true
  })
  const shown: SteerAction[] = []
  const stores = workflowStores()
  const proposals = createAutopilotProposals({
    data: stores.workflows,
    files,
    platform: 'posix',
    opened: (path) => path,
    templates: () => [],
    agents: () => [],
    unattended: () => true,
    accepts: () => true,
    changed: () => {}
  })
  const allowed = () => ({ ok: true as const, level: 'control' as const })
  const gate = createAgentApiGate({
    operations: KERNEL_OPERATIONS,
    handlers: agentApiHandlers({
      views: view.views,
      capture: fakeWindowCapture({ 1: { width: 100, height: 50, scale: 1 } }).capture,
      files,
      steering: {
        steer: async (_window, { action }) => {
          shown.push(action)
          return 'shown'
        }
      },
      nameOf: () => 'Codex',
      ecsModel: () => createEcsModel(files, { activeRule: () => undefined, selectRule: () => ({ ok: true }) as never }),
      autopilots: { proposals: () => proposals, nameOf: () => 'Codex' },
      core: windowlessCore(() => [
        { holder: holderOf(codex), environment, level: 'control', state: 'granted', until: 'app' }
      ]),
      catalog: { available: () => KERNEL_OPERATIONS },
      services: servicesOver(files),
      grants: createGrantJournal({
        file: memoryGrantJournalFile(),
        now: () => 1_000,
        platform: 'posix',
        log: { error: () => {} }
      }),
      granting: { grant: () => ({ reason: 'no-request' }), preGrant: () => ({ ok: true }) },
      clientTokens: {
        platform: 'posix',
        tokens: {
          list: () => [],
          create: async () => ({ reason: 'not-loaded' }),
          revoke: async () => ({ reason: 'unknown-client' })
        }
      },
      ...more
    }),
    access: { check: allowed, peek: allowed, onChange: () => ({ dispose: () => {} }) }
  })
  const streams = new Set<string>(KERNEL_OPERATIONS.filter(isStream).map(({ id }) => id))
  const onlyHuman = new Set<string>(KERNEL_OPERATIONS.flatMap(({ id, callers }) => (callers === 'human' ? [id] : [])))
  const answer = async (operation: string, input: unknown, kind: (typeof GATE_CALLERS)[number] = 'external') => {
    // „Nur der Mensch“ antwortet allein dem Fenster; ein Agent käme gar nicht bis zu einer Datei.
    if (onlyHuman.has(operation)) {
      const owner = { kind: 'owner', environment } as const
      return { answer: await gate.forWindow.answer({ operation, caller: owner, input }), shown }
    }
    const caller: Caller = { ...(kind === 'external' ? codex : ownAgent), environment }
    // Ein Strom sagt mit seinem Stand, was er nennt; Änderungen liest er auf demselben Weg.
    if (streams.has(operation))
      return { answer: await firstOf((signal) => gate.subscribe({ operation, caller, input, signal })), shown }
    return { answer: await gate.answer({ operation, caller, input }), shown }
  }
  return { answer, view, gate }
}

/** Eine Operation, der die Eingabe einen Pfad nennt. */
const named = (operation: string, inputOf: (path: string) => object): ProbeEntry => {
  const file = `.scratch/bereich/issues/01-${SECRET_NAME}.md`
  return {
    stored: { [file]: SECRET_TEXT },
    callers: GATE_CALLERS,
    call: (world, caller) =>
      gateOver(world).answer(operation, inputOf(world.entry(file)), caller as (typeof GATE_CALLERS)[number])
  }
}

/** Die Dateien einer Bibliothek mit einem Workflow und dem Produktmodell, wie die App sie schreibt. */
async function projectFiles(): Promise<Record<string, string>> {
  const files = memoryFiles({})
  const root = absolutePath('/projekt')
  const library = createWorkflowLibrary(files, root)
  const trigger = { trigger: { kind: 'event', event: 'ticket.moved', where: { to: 'done' } } }
  const draft = done(await library.create({ file: `${SECRET_NAME}.bpmn`, definition: workflow(SECRET_NAME, trigger) }))
  done(await library.publish({ file: draft.file, revision: draft.revision, version: '1' }))
  const model = createEcsModel(files, { activeRule: () => undefined, selectRule: () => ({ ok: true }) as never })
  await model.setGap(root, { expected: null, gap: 20 })
  return Object.fromEntries([...files.contents()].map(([path, data]) => [path, new TextDecoder().decode(data)]))
}

/** Der Stand des Produktmodells, wie ihn der Besitzer liest; die Änderung braucht ihn. */
async function modelStand({ environment, files }: DataFolderWorld) {
  const { dataFolder: _rule, ...raw } = files
  const read = await createEcsModel(raw, {
    activeRule: () => undefined,
    selectRule: () => ({ ok: true }) as never
  }).read(environment)
  return 'reason' in read ? null : read.expected
}

/** Eine Operation, die feste Orte der Umgebung liest oder schreibt. */
const placed = async (
  operation: string,
  input: object,
  stored?: Readonly<Record<string, string>>
): Promise<ProbeEntry> => ({
  stored: stored ?? (await projectFiles()),
  callers: GATE_CALLERS,
  situations: stored || operation.startsWith('ecs.') ? FIXED_PLACE : NO_LINKS,
  async call(world, caller) {
    const answer = async (id: string, given: unknown) =>
      gateOver(world).answer(id, given, caller as (typeof GATE_CALLERS)[number])
    const given = operation === 'ecs.edit' ? { ...input, expected: await modelStand(world) } : input
    const told = await answer(operation, given)
    // Produktmodell und Vorschlag nennen keinen Namen; dass sie gelangen, sagt nur der Erfolg.
    return stored || operation === 'autopilots.list' ? told : [told, succeeded(told.answer)]
  }
})

const TICKET = `.scratch/bereich/issues/01-${SECRET_NAME}.md`
const TICKET_TEXT = `# 01: ${SECRET_NAME}\n\n**What to build:** ${SECRET_TEXT}\n\n**Type:** task\n\n**Status:** ready-for-agent\n`

/**
 * Eine Operation des Boards. Sein Ordner ist eine Einstellung und darf auch über dem Datenordner in ihn zeigen. `inputOf` bekommt das abgelegte Ticket und seinen Stand, wie ihn der Besitzer liest.
 */
const onBoard = (
  operation: string,
  inputOf: (path: string, revision: string) => object,
  beside: Readonly<Record<string, string>> = {},
  said: (answer: unknown) => unknown = (answer) => answer
): OperationRow => ({
  files: 'rule',
  probe: () => ({
    stored: { [TICKET]: TICKET_TEXT, ...beside },
    callers: GATE_CALLERS,
    async call(world, caller) {
      const { environment, files } = world
      const path = world.entry(TICKET)
      const root = path.slice(0, path.indexOf('/bereich/'))
      const services = servicesOf(boardServicesOver(boardPartsAt(files, { root, environment })))
      const { dataFolder: _rule, ...raw } = files
      const read = await raw.readText(environment, path)
      const input = inputOf(path, 'version' in read ? read.version : '')
      const told = await gateOver(world, { services }).answer(operation, input, caller as (typeof GATE_CALLERS)[number])
      return said(told.answer)
    }
  })
})

/**
 * Eine Operation des Boards, deren Antwort keinen Namen nennt oder nur den aus der Eingabe: `found` sagt, ob sie die
 * abgelegten Dateien sah.
 */
const askedOnBoard = (
  operation: string,
  stored: Readonly<Record<string, string>>,
  inputOf: (world: DataFolderWorld) => object,
  found: (value: Record<string, unknown>) => boolean,
  situations?: typeof FIXED_PLACE
): OperationRow => ({
  files: 'rule',
  probe: () => ({
    ...{ stored, callers: GATE_CALLERS },
    ...(situations && { situations }),
    async call(world, caller) {
      const services = servicesOf(boardServicesOver(boardParts(world.files)))
      const kind = caller as (typeof GATE_CALLERS)[number]
      const { answer } = await gateOver(world, { services }).answer(operation, inputOf(world), kind)
      if ('reason' in answer) return answer
      return 'value' in answer && found(answer.value as Record<string, unknown>) ? SECRET_NAME : ''
    }
  })
})

/** Der Strom der Ereignisse: jedes mit einem Ort, live und nachgelesen. */
const followed = (): OperationRow => ({
  files: 'rule',
  probe: () => ({
    stored: { [TICKET]: TICKET_TEXT },
    callers: GATE_CALLERS,
    async call(world, caller) {
      const { feed, publish } = sinkWithFeed({ rule: world.rule })
      const { environment } = world
      publish('environment.opened', { environment })
      const { gate } = gateOver(world, { events: feed })
      const by = { ...(caller === 'external' ? codex : ownAgent), environment }
      const told = (seen: unknown[]) => JSON.stringify(seen.slice(1))
      const read = async (input: object, live: boolean) => {
        const over = new AbortController()
        const { signal } = over
        const stream = await gate.subscribe({ operation: 'events.subscribe', caller: by, input, signal })
        if ('reason' in stream) throw new Error(stream.reason)
        const seen: unknown[] = []
        const reading = (async () => {
          for await (const element of stream) seen.push(element)
        })()
        await vi.waitFor(() => expect(seen).toHaveLength(1))
        if (live) for (const { name, payload } of located(environment, world.entry(TICKET))) publish(name, payload)
        // Zuletzt eines ohne Pfad: Kommt es an, sind alle davor entschieden. Liegt schon die Umgebung im Datenordner,
        // kommt gar keines; die Frage ist dann nach der Frist entschieden.
        publish('environment.closed', { environment })
        await vi
          .waitFor(() => expect(told(seen)).toContain('environment.closed'), { timeout: 300 })
          .catch(() => undefined)
        over.abort()
        await reading
        return seen
      }
      const live = await read({}, true)
      return [live, await read({ after: 'b1:1' }, false)]
    }
  })
})

export type OperationRow =
  | { files: 'none'; input: unknown }
  | { files: 'rule'; probe: () => Promise<ProbeEntry> | ProbeEntry }
  | { files: 'own' }

const none = (input: unknown = {}): OperationRow => ({ files: 'none', input })
const byName = (operation: string, inputOf: (path: string) => object): OperationRow => ({
  files: 'rule',
  probe: () => named(operation, inputOf)
})
const byPlace = (operation: string, input: object = {}, stored?: Readonly<Record<string, string>>): OperationRow => ({
  files: 'rule',
  probe: () => placed(operation, input, stored)
})
/** Eine aufgezeichnete Entscheidung, wie das Studio sie ausgibt. */
const recorded = recordMarking([95, 64, true], 32)
export const record = 'value' in recorded ? recorded.value : ''
const example = (id: string): unknown => catalogue(id).example ?? {}

/** Je Operation des Kerns ihre Angabe; mehrere Arten (`kind`, `scope`) bekommen je eine Zeile `<id>#<art>`. */
export const KERNEL_ROWS: Readonly<Record<string, OperationRow>> = {
  'view.windows': none(),
  'view.show': { files: 'own' },
  'view.capture': { files: 'own' },
  'open.view': byName('open.view', (ticket) => ({ view: 'board', feature: 'bereich', ticket })),
  'open.file': byName('open.file', (file) => ({ file })),
  'open.session': none({ session: sid('11111111-1111-4111-8111-111111111111') }),
  'open.ticket': byName('open.ticket', (ticket) => ({ ticket })),
  'go.back': none(),
  'view.highlight': byName('view.highlight', (file) => ({ file, line: 1 })),
  'ecs.list': none(),
  'ecs.inspect': byPlace('ecs.inspect', { id: 'studio:model' }),
  'ecs.edit': byPlace('ecs.edit', { version: 1, expected: { revision: 1, version: '' }, gap: 30 }),
  'ecs.simulate': none({ top: 95, second: 64, keyed: true }),
  'ecs.explain': none(example('ecs.explain')),
  'ecs.replay': none({ record }),
  'autopilots.events': none(),
  'autopilots.list': byPlace('autopilots.list'),
  'autopilots.propose': byPlace('autopilots.propose', {
    name: 'Neu',
    workflow: SECRET_NAME,
    trigger: { event: 'ticket.moved', where: { to: 'done' } }
  }),
  'autopilots.withdraw': none({ proposal: 'gibt-es-nicht' }),
  'board.show': onBoard('board.show', () => ({})),
  'board.create-ticket': onBoard('board.create-ticket', () => ({
    ...{ feature: 'bereich', title: 'Neu', type: 'task', description: 'Neu' }
  })),
  'board.move-ticket': onBoard('board.move-ticket', (ticket, revision) => ({
    ticket,
    revision,
    status: 'ready-for-human'
  })),
  'board.watch': onBoard('board.watch', () => ({})),
  'board.watch-config': byPlace(
    'board.watch-config',
    {},
    {
      '.minimap/workflow.json': JSON.stringify({ version: 1, root: `.scratch/${SECRET_NAME}` })
    }
  ),
  'board.watch-templates': byPlace(
    'board.watch-templates',
    {},
    {
      [`.minimap/templates/${SECRET_NAME}.md`]: `---\nname: ${SECRET_TEXT}\nentries: [ticket]\n---\n\n${SECRET_TEXT}\n`
    }
  ),
  'board.watch-map': onBoard('board.watch-map', () => ({ days: 30 })),
  'board.check-root': askedOnBoard(
    'board.check-root',
    { [TICKET]: TICKET_TEXT },
    (world) => ({ root: world.entry(TICKET).slice(0, -`/issues/01-${SECRET_NAME}.md`.length) }),
    ({ problem }) => problem === null
  ),
  'board.ticket-image': askedOnBoard(
    'board.ticket-image',
    { [TICKET]: TICKET_TEXT, [`.scratch/bereich/issues/assets/01-${SECRET_NAME}-1.gif`]: `GIF89a${SECRET_TEXT}` },
    (world) => ({ ticket: world.entry(TICKET), src: `assets/01-${SECRET_NAME}-1.gif` }),
    ({ mimeType }) => mimeType === 'image/gif'
  ),
  'board.plan-templates': askedOnBoard(
    'board.plan-templates',
    { '.minimap/templates/review.md': SECRET_TEXT },
    () => ({ origin: 'repo' }),
    ({ entries }) => (entries as { reason?: string }[]).some(({ reason }) => reason === 'exists'),
    FIXED_PLACE
  ),
  'board.check-files': askedOnBoard(
    'board.check-files',
    { [TICKET]: TICKET_TEXT },
    (world) => ({ paths: [world.entry(TICKET)] }),
    ({ files }) => (files as { exists: boolean }[]).some(({ exists }) => exists)
  ),
  'board.feature-plans': onBoard('board.feature-plans', () => ({ feature: 'bereich' }), {
    [`.scratch/bereich/specs/${SECRET_NAME}.md`]: `# ${SECRET_TEXT}\n\n## Anforderungen\n\n- **A1** · muss · ${SECRET_TEXT}\n`
  }),
  'board.review-history': none(),
  'core.status': none(),
  'catalog.list': none(),
  'catalog.describe': none({ operation: 'view.show' }),
  'access.journal': none(),
  'access.grant': none({ holder: { kind: 'client', clientId: 'codex-1' }, level: 'see', duration: '15m' }),
  'access.pre-grant': none({ holder: { kind: 'client', clientId: 'codex-1' }, level: 'see' }),
  'client-tokens.create': none({ name: 'Codex' }),
  'client-tokens.revoke': none({ clientId: 'codex-1' }),
  'events.subscribe': followed(),
  ...PROJECT_KIT_ROWS
}

/** Wie das Tor einen Aufruf ohne Dateien annimmt, auch wenn er nichts findet: mit diesen Gründen. */
export const ANSWERED = ['not-found', 'no-previous-view', 'not-loaded', 'unknown-client', 'no-request']

const window = fakePage(1)
const host = fakeConnection('extension-host-1', 'extension-host')

/** Die Routen der API v1 über Dateien der Welt; Board, Vorlagen und Git lesen wie im Zusammenbau. */
export function extensionApiOver(world: GateWorld, more: Partial<ExtensionApiParts> = {}) {
  const { environment, files } = world
  const opened = { name: 'welt', path: environment }
  const parts: ExtensionApiParts = {
    registry: {
      environmentOf: () => opened,
      focusedPage: () => window,
      environmentPages: () => [{ environment: opened, page: window }]
    },
    files,
    sessions: { environmentList: async () => ({ revision: 1, sessions: [] }) },
    tickets: { read: async () => [], write: async () => ({ kind: 'changed' }) },
    templates: async () => [],
    git: { state: async () => ({ reason: 'failed' }) },
    commands: { run: vi.fn() },
    extensionProfile: jsonExtensions(memoryAppData().appData, { error: () => {} }),
    log: { error: vi.fn(), warn: vi.fn(), info: vi.fn(), debug: vi.fn() },
    ...more
  }
  const route = routeHarness<Connection>((router) => routeExtensionApi(router, parts))
  return {
    /** Ein Aufruf aus dem Haupt-Teil einer Nutzer-Erweiterung oder, mit `owner`, aus dem Fenster-Teil. */
    call: (method: keyof typeof extensionApi, input: unknown, owner = false): Promise<unknown> =>
      route.call(extensionApi[method] as never, input as never, owner ? window : host),
    log: (input: unknown) => route.send(extensionApi.log, input as never, host)
  }
}

const extension = 'probe'

/** Eine Methode, der die Eingabe einen Pfad der Umgebung nennt oder die feste Orte darin liest. */
const method = (
  call: (world: DataFolderWorld, path: ReturnType<DataFolderWorld['entry']>) => Promise<unknown>,
  stored: Readonly<Record<string, string>> = { [TICKET]: TICKET_TEXT },
  situations?: typeof FIXED_PLACE
): OperationRow => ({
  files: 'rule',
  probe: () => ({
    stored,
    callers: ['extension'],
    ...(situations && { situations }),
    call: (world) => call(world, world.entry(Object.keys(stored)[0]!))
  })
})

/** Das Ticket, wie das Board es liest, und ein Schreiben, das es ändert. */
const boardOf = ({ environment, files }: DataFolderWorld, path: ReturnType<DataFolderWorld['entry']>) => ({
  tickets: {
    read: async () => [{ ...readTicket(path, TICKET_TEXT, 'h')!, path }],
    write: async () => {
      await files.update(environment, path, () => 'geändert')
      return { kind: 'changed' as const }
    }
  }
})

const CHECKOUT = v.parse(checkoutState, {
  checkout: 'c'.repeat(64),
  branch: SECRET_NAME,
  head: null,
  status: CHECKOUT_STATES[0],
  upstream: UPSTREAM_STATES[0]
})
const SETTINGS = `.minimap/extension-settings/${extension}.json`

/** Je Methode der API v1 ihre Angabe; `set-setting` hat zwei Bereiche. */
export const EXTENSION_API_ROWS: Readonly<Record<string, OperationRow>> = {
  active: { files: 'none', input: undefined },
  readFile: method((world, entry) =>
    extensionApiOver(world).call('readFile', { environment: world.environment, entry })
  ),
  updateFile: method((world, entry) =>
    extensionApiOver(world).call('updateFile', {
      environment: world.environment,
      entry: childEntry(ROOT_ENTRY, ...entry.replace(/\.md$/, '-neu.md').split('/')),
      text: 'neu',
      expect: 'absent'
    })
  ),
  sessions: none({}),
  startSession: none({ template: 'gibt-es-nicht' }),
  tickets: method((world, entry) =>
    extensionApiOver(world, boardOf(world, entry)).call('tickets', { environment: world.environment })
  ),
  writeTicket: method((world, entry) =>
    extensionApiOver(world, boardOf(world, entry)).call('writeTicket', {
      environment: world.environment,
      path: entry,
      hash: 'h',
      change: { kind: 'stage', stage: 'build' }
    })
  ),
  runCommand: none({ id: 'file-search' }),
  settings: method(
    (world) => extensionApiOver(world).call('settings', { extension, environment: world.environment }),
    { [SETTINGS]: JSON.stringify({ wert: SECRET_TEXT }) },
    FIXED_PLACE
  ),
  'setSetting#app': none({ scope: 'app', extension, key: 'wert', value: 1 }),
  'setSetting#folder': method(
    (world) =>
      extensionApiOver(world).call('setSetting', {
        scope: 'folder',
        extension,
        key: 'wert',
        value: 1,
        environment: world.environment
      }),
    { [SETTINGS]: '{}' },
    FIXED_PLACE
  ),
  loadData: none({ extension }),
  saveData: none({ extension, data: { a: 1 } }),
  // Der Stand einer Arbeitskopie nennt Branch und Commit, keine Datei; in einer gesperrten Umgebung auch das nicht.
  gitState: {
    files: 'rule',
    probe: () => ({
      stored: { 'ordner/a.md': 'a' },
      callers: ['extension'],
      situations: ['inside'],
      call: (world) =>
        extensionApiOver(world, {
          git: { state: async () => ({ value: CHECKOUT }) }
        }).call('gitState', { environment: world.environment })
    })
  },
  log: none({ extension, level: 'info', text: 'Hallo' })
}
