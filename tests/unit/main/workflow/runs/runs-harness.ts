/**
 * Die Läufe einer Umgebung hinter dem echten Auflöser (workflow-board/77, 78): echter Monitor, echtes Laufjournal im
 * Speicher, veröffentlichte Workflows in Dateien im Speicher. Der Test sagt, was offen ist und welches Fenster was zeigt;
 * `open` und `shown` ändern sich wie in der App, `closeEnvironment` meldet es dem Auflöser.
 */
import { onTestFinished, vi } from 'vitest'
import { jsonWorkflows } from '@src/main/adapters/app-data/workflow-profile'
import { jsonBoardConfig } from '@src/main/adapters/app-data/board-config'
import type { WindowConnection } from '@src/main/ports/connection'
import { createWorkflowLibrary, createWorkflowRuns, type WorkflowExecutor } from '@src/main/workflows'
import { absolutePath, type AbsolutePath } from '@src/shared/brands'
import { createActivityLedger } from '@src/shared/registration'
import type { WorkflowDefinition, WorkflowNode } from '@src/shared/workflows/model'
import { memoryAppData } from '@tests/fakes/app-data'
import { memoryFiles, type MemoryFiles } from '@tests/fakes/memory-files'
import { freeTickets } from '@tests/fakes/ticket-claims'
import { startGranted } from '@tests/support/granted-runs'
import { workflowRunServices, type RunsGiven } from '@tests/fakes/workflow-runs'

export const root = absolutePath('/projekt')
const box = { x: 0, y: 0, width: 40, height: 30 }

export function ok<T extends object>(result: T): Exclude<T, { reason: string }>
export function ok(result: object) {
  if ('reason' in result) throw new Error(String(result.reason))
  return result
}

/** Ein Schritt, der kein Fenster braucht. */
export const service = (id: string): WorkflowNode => ({
  ...box,
  id,
  kind: 'service',
  settings: { action: { kind: 'command', target: 'build' }, completion: 'result' }
})

/** Start, die Schritte nacheinander, Ende. */
export function workflow(steps: WorkflowNode[], trigger?: Record<string, unknown>): WorkflowDefinition {
  const nodes: WorkflowNode[] = [
    { ...box, id: 'start', kind: 'start', ...(trigger && { settings: { trigger } }) },
    ...steps,
    { ...box, id: 'end', kind: 'end' }
  ]
  const flows = nodes.slice(1).map((node, at) => ({ id: `f${at}`, sourceId: nodes[at]!.id, targetId: node.id }))
  return { id: 'bauen', name: 'Bauen', lanes: [], nodes, flows }
}

/** `more`: weitere Teile des Zusammenbaus über den Dateien der Umgebung; `texts`: was dort schon liegt. */
export async function runsWorld(
  definition: WorkflowDefinition,
  texts: Record<string, string> = {},
  more: (files: MemoryFiles) => Partial<RunsGiven> = () => ({})
) {
  const files = memoryFiles({ '.minimap/workflows/README.md': 'Test', ...texts })
  const library = createWorkflowLibrary(files, root)
  const draft = ok(await library.create({ file: 'Bauen.bpmn', definition }))
  const { file } = ok(await library.publish({ file: draft.file, revision: draft.revision, version: 'v1' }))
  const { appData } = memoryAppData()
  const workflows = jsonWorkflows(appData)
  const execute = vi.fn<WorkflowExecutor['execute']>(async () => ({ value: { kind: 'complete' } }))
  const open = new Set<AbsolutePath>([root])
  const shown = new Set<WindowConnection>()
  const activity = createActivityLedger()
  const environment = { path: root, name: 'Projekt' }
  const given: RunsGiven = {
    claimTicket: freeTickets,
    trackActivity: activity.start,
    boardConfig: jsonBoardConfig(appData),
    registry: {
      environmentPages: () => [...shown].map((page) => ({ page, environment })),
      environmentOf: ({ id }) => ([...shown].some((page) => page.id === id) ? environment : null)
    },
    opener: { openEnvironments: () => [...open] },
    files,
    workflows,
    git: { workflow: { head: async () => ({ reason: 'failed' }) } },
    workflowActors: {
      executors: [{ available: () => true, execute }],
      authority: () => ({ allowed: true, connected: true, level: 'full' }),
      unattended: () => true
    },
    ...more(files)
  }
  const started: ReturnType<typeof workflowRunServices>[] = []
  /** Der Hauptprozess beginnt, auch noch einmal mit demselben Profil. */
  function start() {
    const running = workflowRunServices(given)
    started.push(running)
    return running
  }
  onTestFinished(() => started.forEach((one) => one.dispose()))
  const app = start()
  const journal = createWorkflowRuns(workflows, root)
  const runs = () => ok(journal.list()).runs
  return {
    ...{
      app,
      start,
      execute,
      files,
      appData,
      workflows,
      activity,
      runs,
      version: { id: 'bauen', version: 'v1', file }
    },
    last: () => runs().at(-1)?.checkpoints.at(-1),
    /** Startet mit allen Rechten, wie eine CLI es täte: ohne Fenster. */
    async begin() {
      const { plan } = ok(await app.ask(root, (service) => service.preview({ id: 'bauen', version: 'v1', file })))
      const input = { plan, keys: plan.permissions.map(({ key }) => key), values: {} }
      return ok(await app.ask(root, (service) => startGranted(service, input))).runId
    },
    show: (page: WindowConnection) => void shown.add(page),
    hide: (page: WindowConnection) => void shown.delete(page),
    closeEnvironment() {
      open.delete(root)
      shown.clear()
      app.services.environmentClosed()
    },
    openEnvironment() {
      open.add(root)
      app.services.environmentOpened()
    }
  }
}

/** Ein Auftrag, den der Test selbst beantwortet. */
export function pending(execute: Awaited<ReturnType<typeof runsWorld>>['execute']) {
  let answer: (outcome: Awaited<ReturnType<WorkflowExecutor['execute']>>['value']) => void = () => undefined
  execute.mockImplementationOnce(() => new Promise((done) => (answer = (value) => done({ value }))))
  return (value: Parameters<typeof answer>[0] = { kind: 'complete' }) => answer(value)
}
