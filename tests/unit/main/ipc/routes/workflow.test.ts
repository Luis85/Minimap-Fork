import { sha256OfText } from '@src/main/adapters/node-hash'
import { workflowStores } from '@tests/fakes/workflow-profile'
import { join } from 'node:path'
import type * as v from 'valibot'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { OutputOf } from '@src/shared/contract/define'
import { workflow } from '@src/shared/contract/workflow'
import { defaultConfig } from '@src/shared/workflow/config'
import type { WorkflowConfigState } from '@src/shared/workflow/model'
import { routeWorkflow, type WorkflowParts } from '@src/main/ipc/routes/workflow'
import { saveWorkflowConfig, workflowDefaults } from '@src/main/workflow/config-store'
import { readTicketImage, ticketImageToOpen } from '@src/main/workflow/images'
import { resolveRoot } from '@src/main/workflow/read'
import { checkReference } from '@src/main/workflow/entries'
import type { WindowConnection as Page } from '@src/main/ports/connection'
import { createSerially } from '@src/shared/util/serially'
import { boardParts, boardServicesOver, servicesOf } from '@tests/fakes/agent-board'
import { fakePage } from '@tests/fakes/connection'
import { memoryFiles } from '@tests/fakes/memory-files'
import { routeHarness, type RouteHarness } from '@tests/support/route-harness'
import { windowOperations } from '@tests/support/window-operations'
import { config, content, contentsOf, saved, titles, windowOf, type FakeWindow } from './workflow-fakes'
import { templateLists } from './workflow-fakes'

/** Lesen und Schreiben sind ersetzt: Der Datei-Port wird nur weitergereicht, darum ohne die Tür (`guarded`). */
const { guarded: _door, ...files } = memoryFiles({})

const state = vi.hoisted(() => ({
  windows: [] as FakeWindow[],
  write: undefined as unknown,
  lists: { repo: [] as unknown[], local: [] as unknown[], invalid: [] as unknown[] },
  states: [] as unknown[]
}))

const mocks = vi.hoisted(() => ({
  workflowConfigState: vi.fn(),
  writeRepoConfig: vi.fn(),
  readTemplateLists: vi.fn(),
  writeTemplate: vi.fn(),
  deleteTemplate: vi.fn(),
  seedBuiltinTemplates: vi.fn(),
  configChanged: vi.fn(),
  templatesChanged: vi.fn(),
  copyOfTicket: vi.fn(),
  openPath: vi.fn(),
  log: { error: vi.fn(), info: vi.fn() }
}))

vi.mock('@src/main/explorer/entries', () => ({ resolveEntry: vi.fn() }))
vi.mock('@src/main/workflow/config-store', () => ({
  saveWorkflowConfig: vi.fn(),
  storedWorkflowEntry: vi.fn(),
  workflowDefaults: vi.fn()
}))
vi.mock('@src/main/workflow/images', () => ({ readTicketImage: vi.fn(), ticketImageToOpen: vi.fn() }))
vi.mock('@src/main/workflow/read', () => ({ resolveRoot: vi.fn() }))
vi.mock('@src/main/workflow/worktree-board', () => ({ copyOfTicket: mocks.copyOfTicket }))
vi.mock('@src/shared/workflow/pending-links', () => ({
  forgetLink: vi.fn(),
  pendingLinks: vi.fn(),
  rememberLink: vi.fn()
}))
vi.mock('@src/main/workflow/entries', () => ({ checkReference: vi.fn() }))
vi.mock('@src/main/workflow/write-feature', () => ({ createFeature: vi.fn() }))
vi.mock('@src/main/workflow/write-spec', () => ({ assignEpic: vi.fn(), editFeature: vi.fn() }))
vi.mock('@src/main/workflow/write-sunset', () => ({ setFeatureSunset: vi.fn() }))
vi.mock('@src/main/workflow/write-ticket', () => ({ createTicket: vi.fn(), updateTicket: vi.fn() }))
vi.mock('@src/main/workflow/repo-config', () => ({
  workflowConfigState: mocks.workflowConfigState,
  workflowConfigWithEntry: async (...asked: unknown[]) => ({ state: await mocks.workflowConfigState(...asked) }),
  writeRepoConfig: mocks.writeRepoConfig
}))
vi.mock('@src/main/workflow/templates', () => ({
  readTemplateLists: mocks.readTemplateLists,
  writeTemplate: mocks.writeTemplate,
  deleteTemplate: mocks.deleteTemplate,
  seedBuiltinTemplates: mocks.seedBuiltinTemplates,
  planBuiltinTemplates: vi.fn()
}))
/** Die Wächter des Boards, ersetzt: Eine Route sagt ihnen nur, was sie schrieb; wer dann neu liest, prüft `board-feed.test.ts`. */
const board = {
  state: { serially: createSerially() },
  watch: {
    onConfig: () => ({ dispose: () => {} }),
    refreshWorkflow: vi.fn(),
    configChanged: mocks.configChanged,
    templatesChanged: mocks.templatesChanged
  }
}

/** Der Stand, den das Speichern verlangt (lokal steht hier nie ein Eintrag im Profil), und die Konfiguration, wie das Fenster sie damit bekommt (workflow-board/81). */
const revisionOf = (read: WorkflowConfigState) => read.hash ?? sha256OfText('null')
const shown = (read: WorkflowConfigState) => ({ ...read, revision: revisionOf(read) })

let route: RouteHarness<Page>

const ost = contentsOf('ost-1')
const ost2 = contentsOf('ost-2')
const west = contentsOf('west')

/** Ruft eine Anfrage so auf, als käme sie aus einem Fenster der Umgebung `folder`. */
const call = <E extends Parameters<RouteHarness<Page>['call']>[0]>(
  entry: E,
  input: v.InferInput<E['input']>,
  folder = '/ost'
): Promise<OutputOf<E>> => route.call(entry, input, { ...fakePage(1), environment: folder } as unknown as Page)

beforeEach(() => {
  vi.clearAllMocks()
  for (const one of [ost, ost2, west]) {
    one.destroyed = false
    one.send.mockClear()
  }
  state.windows = [windowOf('/ost', ost), windowOf('/ost', ost2), windowOf('/west', west)]
  mocks.readTemplateLists.mockImplementation((_files: unknown, path: string) =>
    Promise.resolve({ repo: [], local: [], invalid: [], path })
  )
  const registry = {
    // Das Fenster, das fragt, trägt den Ordner im Feld `environment`.
    environmentOf: (sender: { environment?: string }) =>
      sender.environment ? { path: sender.environment, name: '' } : null,
    environmentPages: () =>
      state.windows.map(({ environment, contents }) => ({ environment, page: contents as unknown as Page }))
  }
  const stores = workflowStores()
  const appFiles = { file: (...parts: string[]) => ['/profil', ...parts].join('/') }
  const shared = { ...stores, files, board, registry, appFiles, log: mocks.log, pathPlatform: 'posix' }
  // Geschrieben wird im Dienst, die Route fragt am Tor (workflow-board/81).
  const services = servicesOf(boardServicesOver(shared as unknown as ReturnType<typeof boardParts>))
  const parts = {
    files,
    images: { forPage: () => ({}) },
    board,
    services,
    operations: windowOperations(services, registry as unknown as WorkflowParts['registry']),
    ...stores,
    appFiles,
    registry,
    shell: { openPath: mocks.openPath },
    log: mocks.log
  } as unknown as WorkflowParts
  route = routeHarness<Page>((router) => routeWorkflow(router, parts))
})

describe('Bilder und „Datei öffnen“ eines Tickets aus einem Worktree (worktree-management/12)', () => {
  const TICKET = '.scratch/board/issues/12-karte.md'

  beforeEach(() => void mocks.workflowConfigState.mockResolvedValue(config('repo')))

  it('liest ein Bild aus dem Ordner der geltenden Fassung, sonst aus der Umgebung', async () => {
    vi.mocked(readTicketImage).mockResolvedValue({ kind: 'missing' })
    // Der Dienst fragt vor und nach dem Lesen, welche Fassung gilt.
    mocks.copyOfTicket.mockResolvedValueOnce('/ost.worktrees/board').mockResolvedValueOnce('/ost.worktrees/board')
    await call(workflow.ticketImage, { ticket: TICKET, src: 'assets/a.png' })
    expect(mocks.copyOfTicket).toHaveBeenCalledWith(board.state, files, '/ost', TICKET)
    expect(readTicketImage).toHaveBeenLastCalledWith(files, '/ost.worktrees/board', TICKET, 'assets/a.png', 'whole')
    mocks.copyOfTicket.mockResolvedValueOnce(undefined).mockResolvedValueOnce(undefined)
    await call(workflow.ticketImage, { ticket: TICKET, src: 'assets/a.png' })
    expect(readTicketImage).toHaveBeenLastCalledWith(files, '/ost', TICKET, 'assets/a.png', 'whole')
  })

  it('öffnet die Datei im Worktree mit dem System; gilt der Hauptordner, öffnet nichts', async () => {
    mocks.copyOfTicket.mockResolvedValueOnce(undefined)
    expect(await call(workflow.openTicketFile, { path: TICKET })).toEqual({ kind: 'main' })
    expect(mocks.openPath).not.toHaveBeenCalled()
    mocks.copyOfTicket.mockResolvedValueOnce('/ost.worktrees/board')
    mocks.openPath.mockResolvedValueOnce(null)
    expect(await call(workflow.openTicketFile, { path: TICKET })).toEqual({ kind: 'opened' })
    expect(mocks.openPath).toHaveBeenCalledWith(
      join('/ost.worktrees/board', '.scratch', 'board', 'issues', '12-karte.md')
    )
    mocks.copyOfTicket.mockResolvedValueOnce('/ost.worktrees/board')
    mocks.openPath.mockResolvedValueOnce('kein Programm')
    expect(await call(workflow.openTicketFile, { path: TICKET })).toEqual({ kind: 'failed' })
  })

  it('öffnet ein Bild der Fassung im Worktree mit dem System, aufgelöst im Hauptprozess', async () => {
    mocks.copyOfTicket.mockResolvedValueOnce(undefined)
    expect(await call(workflow.openTicketImage, { ticket: TICKET, src: 'assets/a.png' })).toEqual({ kind: 'main' })
    expect(ticketImageToOpen).not.toHaveBeenCalled()
    mocks.copyOfTicket.mockResolvedValueOnce('/ost.worktrees/board')
    vi.mocked(ticketImageToOpen).mockResolvedValueOnce('/echt/a.png')
    mocks.openPath.mockResolvedValueOnce(null)
    expect(await call(workflow.openTicketImage, { ticket: TICKET, src: 'assets/a.png' })).toEqual({ kind: 'opened' })
    expect(mocks.copyOfTicket).toHaveBeenLastCalledWith(board.state, files, '/ost', TICKET)
    expect(ticketImageToOpen).toHaveBeenCalledWith(files, '/ost.worktrees/board', TICKET, 'assets/a.png')
    expect(mocks.openPath).toHaveBeenCalledWith('/echt/a.png')
  })

  it('öffnet nichts, wenn das Bild nicht im Ordner der Fassung liegt, und meldet es', async () => {
    mocks.copyOfTicket.mockResolvedValueOnce('/ost.worktrees/board')
    vi.mocked(ticketImageToOpen).mockResolvedValueOnce(undefined)
    expect(await call(workflow.openTicketImage, { ticket: TICKET, src: '../../x.png' })).toEqual({ kind: 'failed' })
    expect(mocks.openPath).not.toHaveBeenCalled()
    mocks.copyOfTicket.mockResolvedValueOnce('/ost.worktrees/board')
    vi.mocked(ticketImageToOpen).mockResolvedValueOnce('/echt/a.png')
    mocks.openPath.mockResolvedValueOnce('kein Programm')
    expect(await call(workflow.openTicketImage, { ticket: TICKET, src: 'assets/a.png' })).toEqual({ kind: 'failed' })
  })
})

describe('workflow.saveConfig („Speichern“ im Einstellungsdialog)', () => {
  const input = { config: defaultConfig(titles, 'p', 'f', 'b'), hash: 'h1' }

  beforeEach(() => {
    vi.mocked(workflowDefaults).mockReturnValue(defaultConfig(titles, 'p', 'f', 'b'))
    vi.mocked(resolveRoot).mockResolvedValue({ path: '/ost/.scratch' })
  })

  it('weist einen unbrauchbaren Ordner mit dem Grund ab, ohne zu schreiben', async () => {
    vi.mocked(resolveRoot).mockResolvedValue({ problem: 'not-folder' })
    expect(await call(workflow.saveConfig, input)).toEqual({ kind: 'invalid', problem: 'not-folder' })
    expect(mocks.writeRepoConfig).not.toHaveBeenCalled()
    expect(saveWorkflowConfig).not.toHaveBeenCalled()
  })

  it('lässt einen Ordner zu, den es noch nicht gibt', async () => {
    vi.mocked(resolveRoot).mockResolvedValue({ problem: 'missing' })
    vi.mocked(checkReference).mockResolvedValue({ kind: 'invalid' } as never)
    mocks.workflowConfigState.mockResolvedValue(config('local'))
    expect((await call(workflow.saveConfig, { ...input, hash: revisionOf(config('local')) })).kind).toBe('saved')
  })

  it('weist einen fehlenden Ordner hinter einem Verweis nach draußen ab', async () => {
    vi.mocked(resolveRoot).mockResolvedValue({ problem: 'missing' })
    vi.mocked(checkReference).mockResolvedValue(undefined)
    expect(await call(workflow.saveConfig, input)).toEqual({ kind: 'invalid', problem: 'outside' })
  })

  it('meldet „changed“ mit dem neuen Stand, wenn der Dialog einen anderen Stand bearbeitet hat', async () => {
    const before = config('repo', { hash: 'h2' })
    mocks.workflowConfigState.mockResolvedValue(before)
    expect(await call(workflow.saveConfig, input)).toEqual({ kind: 'changed', state: shown(before) })
    expect(mocks.configChanged.mock.calls).toEqual([['/ost']])
    expect(mocks.writeRepoConfig).not.toHaveBeenCalled()
  })

  it('schreibt bei vorhandener Datei ins Repository und sagt den Fenstern Bescheid', async () => {
    const after = config('repo', { hash: 'h3' })
    mocks.workflowConfigState.mockResolvedValueOnce(config('repo')).mockResolvedValue(after)
    mocks.writeRepoConfig.mockResolvedValue({ kind: 'saved', hash: 'h3' })
    expect(await call(workflow.saveConfig, input)).toEqual({ kind: 'saved', state: shown(after) })
    expect(mocks.writeRepoConfig).toHaveBeenCalledWith(files, '/ost', expect.anything(), 'h1', true)
    expect(mocks.configChanged.mock.calls).toEqual([['/ost']])
  })

  it('behält die Prompts in der Datei, wenn Datei-Vorlagen nur Einstiege des Autopiloten anbieten (always-on-agents/05)', async () => {
    mocks.workflowConfigState.mockResolvedValue(config('repo'))
    mocks.writeRepoConfig.mockResolvedValue({ kind: 'saved', hash: 'h3' })
    mocks.readTemplateLists.mockResolvedValue(templateLists({ auto: ['auto-ticket'] }, { bug: ['auto-bug-ticket'] }))
    await call(workflow.saveConfig, input)
    expect(mocks.writeRepoConfig).toHaveBeenLastCalledWith(files, '/ost', expect.anything(), 'h1', true)

    // Bietet eine Datei einen Einstieg der Übernahme an, fallen sie weg.
    mocks.readTemplateLists.mockResolvedValue(templateLists({ auto: ['auto-ticket', 'new-feature'] }))
    await call(workflow.saveConfig, input)
    expect(mocks.writeRepoConfig).toHaveBeenLastCalledWith(files, '/ost', expect.anything(), 'h1', false)
  })

  it('gibt einen Fehler beim Schreiben unverändert weiter und sagt keinem Fenster etwas', async () => {
    const failed = { kind: 'failed', reason: 'locked', entry: '.minimap/workflow.json' }
    mocks.workflowConfigState.mockResolvedValue(config('repo'))
    mocks.writeRepoConfig.mockResolvedValue(failed)
    expect(await call(workflow.saveConfig, input)).toEqual(failed)
    expect(mocks.configChanged).not.toHaveBeenCalled()
  })

  it('meldet „changed“, wenn die Datei zwischendurch geändert wurde', async () => {
    const after = config('repo', { hash: 'h9' })
    mocks.workflowConfigState.mockResolvedValueOnce(config('repo')).mockResolvedValue(after)
    mocks.writeRepoConfig.mockResolvedValue({ kind: 'conflict' })
    expect(await call(workflow.saveConfig, input)).toEqual({ kind: 'changed', state: shown(after) })
    expect(mocks.configChanged.mock.calls).toEqual([['/ost']])
  })

  it('speichert ohne Repository-Datei lokal und sagt den Fenstern Bescheid', async () => {
    const after = config('local', { config: { ...config('local').config, root: 'plan' } })
    mocks.workflowConfigState.mockResolvedValueOnce(config('local')).mockResolvedValue(after)
    expect(await call(workflow.saveConfig, { ...input, hash: revisionOf(config('local')) })).toEqual({
      kind: 'saved',
      state: shown(after)
    })
    expect(saveWorkflowConfig).toHaveBeenCalledTimes(1)
    expect(mocks.configChanged.mock.calls).toEqual([['/ost']])
  })
})

describe('workflow.storeConfigInRepo („Im Repository speichern“)', () => {
  it('lässt eine vorhandene Datei in Ruhe und meldet sie als „exists“, ohne zu schreiben oder zu melden', async () => {
    const before = config('repo')
    mocks.workflowConfigState.mockResolvedValue(before)
    expect(await call(workflow.storeConfigInRepo, undefined)).toEqual({ kind: 'exists', state: shown(before) })
    expect(mocks.writeRepoConfig).not.toHaveBeenCalled()
    expect(mocks.configChanged).not.toHaveBeenCalled()
  })

  it('meldet „refused“ ohne Stand und sagt keinem Fenster etwas', async () => {
    mocks.workflowConfigState.mockResolvedValue(config('local'))
    mocks.writeRepoConfig.mockResolvedValue({ kind: 'refused' })
    expect(await call(workflow.storeConfigInRepo, undefined)).toEqual({ kind: 'refused' })
    expect(mocks.configChanged).not.toHaveBeenCalled()
  })

  it('meldet „failed“ mit Grund und Eintrag und sagt keinem Fenster etwas', async () => {
    mocks.workflowConfigState.mockResolvedValue(config('local'))
    const failed = { kind: 'failed', reason: 'locked', entry: '.minimap/workflow.json' }
    mocks.writeRepoConfig.mockResolvedValue(failed)
    expect(await call(workflow.storeConfigInRepo, undefined)).toEqual(failed)
    expect(mocks.configChanged).not.toHaveBeenCalled()
  })

  it('legt die Datei an („saved“) und gibt den neuen Stand nur den Fenstern dieser Umgebung', async () => {
    const before = config('local')
    const after = config('repo')
    mocks.workflowConfigState.mockResolvedValueOnce(before).mockResolvedValue(after)
    mocks.writeRepoConfig.mockResolvedValue({ kind: 'saved', hash: 'h1' })
    expect(await call(workflow.storeConfigInRepo, undefined)).toEqual({ kind: 'saved', state: shown(after) })
    expect(mocks.writeRepoConfig).toHaveBeenCalledWith(files, '/ost', before.config, null, true, undefined)
    expect(mocks.configChanged.mock.calls).toEqual([['/ost']])
  })

  it('meldet „exists“ mit dem neuen Stand, wenn die Datei zwischendurch entstand, und sagt den Fenstern Bescheid', async () => {
    const after = config('repo')
    mocks.workflowConfigState.mockResolvedValueOnce(config('local')).mockResolvedValue(after)
    mocks.writeRepoConfig.mockResolvedValue({ kind: 'exists' })
    expect(await call(workflow.storeConfigInRepo, undefined)).toEqual({ kind: 'exists', state: shown(after) })
    expect(mocks.configChanged.mock.calls).toEqual([['/ost']])
  })

  it('nimmt die Prompts nur mit in die Datei, solange keine Datei-Vorlage einen ihrer Einstiege anbietet', async () => {
    mocks.workflowConfigState.mockResolvedValue(config('local'))
    mocks.writeRepoConfig.mockResolvedValue({ kind: 'refused' })
    await call(workflow.storeConfigInRepo, undefined)
    expect(mocks.writeRepoConfig).toHaveBeenLastCalledWith(files, '/ost', expect.anything(), null, true, undefined)

    // Eine Vorlage nur für den Autopiloten: Die Prompts bleiben Quelle und bleiben in der Datei.
    mocks.readTemplateLists.mockResolvedValue(templateLists({ auto: ['auto-ticket'] }))
    await call(workflow.storeConfigInRepo, undefined)
    expect(mocks.writeRepoConfig).toHaveBeenLastCalledWith(files, '/ost', expect.anything(), null, true, undefined)

    mocks.readTemplateLists.mockResolvedValue(templateLists({}, { x: ['ticket'] }))
    await call(workflow.storeConfigInRepo, undefined)
    expect(mocks.writeRepoConfig).toHaveBeenLastCalledWith(files, '/ost', expect.anything(), null, false, undefined)
  })
})

describe('Vorlagenliste nach eigenem Schreiben', () => {
  it.each(['local', 'repo'] as const)('speichern (%s) sagt den Wächtern Herkunft und Umgebung', async (origin) => {
    mocks.writeTemplate.mockResolvedValue(saved)
    await call(workflow.saveTemplate, { origin, id: 'a', template: content })
    expect(mocks.templatesChanged.mock.calls).toEqual([[origin, '/ost']])
  })

  it.each([
    { kind: 'changed' },
    { kind: 'exists' },
    { kind: 'refused' },
    { kind: 'failed', reason: 'locked', entry: 'a.json' }
  ])('speichern mit Ergebnis %j: nichts wird gemeldet, das Ergebnis geht durch', async (result) => {
    mocks.writeTemplate.mockResolvedValue(result)
    expect(await call(workflow.saveTemplate, { origin: 'local', id: 'a', template: content })).toEqual(result)
    expect(mocks.templatesChanged).not.toHaveBeenCalled()
  })

  it('löschen: nur „deleted“ meldet', async () => {
    mocks.deleteTemplate.mockResolvedValue({ kind: 'deleted' })
    await call(workflow.deleteTemplate, { origin: 'repo', id: 'a' })
    expect(mocks.templatesChanged.mock.calls).toEqual([['repo', '/ost']])

    mocks.templatesChanged.mockClear()
    for (const result of [
      { kind: 'missing' },
      { kind: 'changed' },
      { kind: 'refused' },
      { kind: 'failed', reason: 'locked', entry: 'a.json' }
    ]) {
      mocks.deleteTemplate.mockResolvedValue(result)
      expect(await call(workflow.deleteTemplate, { origin: 'repo', id: 'a' })).toEqual(result)
    }
    expect(mocks.templatesChanged).not.toHaveBeenCalled()
  })

  it('Vorgaben anlegen: eine angelegte Datei meldet, nur übersprungene nicht', async () => {
    mocks.workflowConfigState.mockResolvedValue(
      config('local', { config: defaultConfig(titles, 'p {{file}}', 'f {{name}}', 'b {{name}}') })
    )
    mocks.seedBuiltinTemplates.mockResolvedValue([
      { id: 'a', action: 'skip', reason: 'exists' },
      { id: 'b', action: 'create' }
    ])
    await call(workflow.seedTemplates, { origin: 'repo' })
    expect(mocks.templatesChanged.mock.calls).toEqual([['repo', '/ost']])

    mocks.templatesChanged.mockClear()
    mocks.seedBuiltinTemplates.mockResolvedValue([
      { id: 'a', action: 'skip', reason: 'exists' },
      { id: 'b', action: 'skip', reason: 'failed' }
    ])
    await call(workflow.seedTemplates, { origin: 'repo' })
    expect(mocks.templatesChanged).not.toHaveBeenCalled()
  })
})
