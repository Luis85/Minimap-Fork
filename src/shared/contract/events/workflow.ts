/**
 * Ereignisse der Workflow-Läufe (architecture/128): Ursprung der Läufe ist das Laufjournal
 * (`main/workflows/runs/events.ts`, nach jedem geschriebenen Prüfpunkt), der Start einer Aufgabe die Ausführung
 * (`main/workflows/monitor/dispatch.ts`), der Aktivierungen ihre Ablage (`main/workflows/triggers/storage.ts`).
 * Die Workflows sind keine Kern-Erweiterung; ihre Ereignisse gehören dem Kern.
 *
 * Die Grundform `run-started`, `run-waiting`, `run-resumed`, `run-ended` mit denselben Feldnamen teilen
 * sich die Bereiche, die Läufe kennen; die Wortmengen gehören dem Bereich. Simulationen und Testläufe
 * (`testNodeId`) melden nichts.
 */
import * as v from 'valibot'
import { INTERCEPTOR_ID, REJECT_REASON } from '../../extension-api/intercept'
import { coreEvent, environment } from './define'

/** Die Kennung eines Laufs, gleich welcher Art (Workflow, Autopilot, Agent). */
export const runId = v.pipe(v.string(), v.nonEmpty(), v.maxLength(4_096), v.brand('RunId'))
/** Die ID eines Workflows aus seiner Definition. */
export const workflowId = v.pipe(v.string(), v.regex(/^\S+$/), v.maxLength(4_096), v.brand('WorkflowId'))
/** Die Kennung eines Knotens im Workflow (Aufgabe). */
export const taskId = v.pipe(v.string(), v.regex(/^\S+$/), v.maxLength(4_096), v.brand('WorkflowTaskId'))

/** Die Kennung eines Eingreifers (architecture/136): Kern-Erweiterung oder Instanz einer Nutzer-Erweiterung. */
export const interceptorId = v.pipe(v.string(), v.regex(INTERCEPTOR_ID), v.maxLength(80), v.brand('InterceptorId'))
/** Der Grund einer Ablehnung, ein Wort aus der Menge, die der Eingreifer erklärt. */
export const rejectReason = v.pipe(v.string(), v.regex(REJECT_REASON), v.maxLength(64), v.brand('RejectReason'))

export const RUN_TRIGGERS = ['manual', 'event', 'schedule', 'completion'] as const
/** `interceptor`: Ein Eingreifer fiel aus (Prüfung ausgefallen); eine Person wiederholt oder überspringt ihn. */
export const RUN_WAITS = ['human', 'event', 'timer', 'agent', 'limit', 'interceptor'] as const
/** Die Grenzen eines Laufs: Schritte (`maxSteps`) und Budget der Freigabe. */
export const RUN_LIMITS = ['steps', 'budget'] as const
/** `rejected`: Ein Eingreifer lehnte den Lauf ab, bevor er begann (architecture/136); er meldete kein `run-started`. */
export const RUN_OUTCOMES = ['completed', 'failed', 'stopped', 'cancelled', 'unknown', 'rejected'] as const
/**
 * Wie eine Aufgabe endet. `skipped`: lief nicht, weil eine Prüfung vor der Ausführung sie anhielt; `rejected`: ein
 * Eingreifer lehnte sie vor der Ausführung ab (architecture/136); `unknown`: Ausgang unklar.
 */
export const TASK_OUTCOMES = ['completed', 'failed', 'skipped', 'rejected', 'unknown'] as const
/** Die Arten der Knoten, die als Aufgabe laufen; Gateways, Start, Ende und Teilprozesse sind keine. */
export const TASK_KINDS = ['human', 'prompt', 'service', 'agent', 'call'] as const
export const ACTIVATION_STATES = ['active', 'paused', 'off'] as const

const limit = v.optional(v.picklist(RUN_LIMITS))
/** Bei `outcome: 'rejected'`: wer ablehnte und warum. */
const rejection = { by: v.optional(interceptorId), reason: v.optional(rejectReason) }

export const workflowEvents = [
  coreEvent(
    'workflow.run-started',
    'A workflow run started and its first checkpoint is in the run journal.',
    {
      environment,
      workflow: workflowId,
      run: runId,
      trigger: v.picklist(RUN_TRIGGERS),
      source: v.optional(runId)
    },
    { environment: '/projects/demo', workflow: 'release-check', run: 'run-20261220-0001', trigger: 'event' }
  ),
  coreEvent(
    'workflow.run-waiting',
    'A workflow run waits: for you, an event, a timer, an agent, a limit or a failed check.',
    {
      run: runId,
      for: v.picklist(RUN_WAITS),
      limit
    },
    { run: 'run-20261220-0001', for: 'human' }
  ),
  coreEvent(
    'workflow.run-resumed',
    'A workflow run that waited or had ended runs again.',
    { run: runId },
    { run: 'run-20261220-0001' }
  ),
  coreEvent(
    'workflow.run-ended',
    'A workflow run came to an end, was rejected before it began, or its outcome is unclear after a restart.',
    { run: runId, outcome: v.picklist(RUN_OUTCOMES), limit, ...rejection },
    { run: 'run-20261220-0001', outcome: 'rejected', by: 'git', reason: 'dirty-worktree' }
  ),
  coreEvent(
    'workflow.task-started',
    'A task of a workflow run is about to run.',
    {
      run: runId,
      task: taskId,
      kind: v.picklist(TASK_KINDS)
    },
    { run: 'run-20261220-0001', task: 'write-tests', kind: 'agent' }
  ),
  coreEvent(
    'workflow.task-ended',
    'A task of a workflow run came to an end, did not run, or has an unclear outcome.',
    {
      run: runId,
      task: taskId,
      outcome: v.picklist(TASK_OUTCOMES),
      ...rejection
    },
    { run: 'run-20261220-0001', task: 'write-tests', outcome: 'completed' }
  ),
  coreEvent(
    'workflow.activation-changed',
    'The activation of a workflow trigger is now active, paused or off.',
    {
      environment,
      workflow: workflowId,
      state: v.picklist(ACTIVATION_STATES)
    },
    { environment: '/projects/demo', workflow: 'release-check', state: 'active' }
  )
] as const
