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
import { coreEvent, environment } from './define'

/** Die Kennung eines Laufs, gleich welcher Art (Workflow, Autopilot, Agent). */
export const runId = v.pipe(v.string(), v.nonEmpty(), v.maxLength(4_096), v.brand('RunId'))
/** Die ID eines Workflows aus seiner Definition. */
export const workflowId = v.pipe(v.string(), v.regex(/^\S+$/), v.maxLength(4_096), v.brand('WorkflowId'))
/** Die Kennung eines Knotens im Workflow (Aufgabe). */
export const taskId = v.pipe(v.string(), v.regex(/^\S+$/), v.maxLength(4_096), v.brand('WorkflowTaskId'))

export const RUN_TRIGGERS = ['manual', 'event', 'schedule', 'completion'] as const
export const RUN_WAITS = ['human', 'event', 'timer', 'agent', 'limit'] as const
/** Die Grenzen eines Laufs: Schritte (`maxSteps`) und Budget der Freigabe. */
export const RUN_LIMITS = ['steps', 'budget'] as const
export const RUN_OUTCOMES = ['completed', 'failed', 'stopped', 'cancelled', 'unknown'] as const
/**
 * Wie eine Aufgabe endet. `skipped`: lief nicht, weil eine Prüfung vor der Ausführung sie anhielt; `rejected`: für
 * einen späteren Abfangpunkt vor der Ausführung reserviert, heute nie gemeldet; `unknown`: Ausgang unklar.
 */
export const TASK_OUTCOMES = ['completed', 'failed', 'skipped', 'rejected', 'unknown'] as const
/** Die Arten der Knoten, die als Aufgabe laufen; Gateways, Start, Ende und Teilprozesse sind keine. */
export const TASK_KINDS = ['human', 'prompt', 'service', 'agent', 'call'] as const
export const ACTIVATION_STATES = ['active', 'paused', 'off'] as const

const limit = v.optional(v.picklist(RUN_LIMITS))

export const workflowEvents = [
  coreEvent('workflow.run-started', 'A workflow run started and its first checkpoint is in the run journal.', {
    environment,
    workflow: workflowId,
    run: runId,
    trigger: v.picklist(RUN_TRIGGERS),
    source: v.optional(runId)
  }),
  coreEvent('workflow.run-waiting', 'A workflow run waits: for you, an event, a timer, an agent or at a limit.', {
    run: runId,
    for: v.picklist(RUN_WAITS),
    limit
  }),
  coreEvent('workflow.run-resumed', 'A workflow run that waited or had ended runs again.', { run: runId }),
  coreEvent('workflow.run-ended', 'A workflow run came to an end, or its outcome is unclear after a restart.', {
    run: runId,
    outcome: v.picklist(RUN_OUTCOMES),
    limit
  }),
  coreEvent('workflow.task-started', 'A task of a workflow run is about to run.', {
    run: runId,
    task: taskId,
    kind: v.picklist(TASK_KINDS)
  }),
  coreEvent('workflow.task-ended', 'A task of a workflow run came to an end, did not run, or has an unclear outcome.', {
    run: runId,
    task: taskId,
    outcome: v.picklist(TASK_OUTCOMES)
  }),
  coreEvent('workflow.activation-changed', 'The activation of a workflow trigger is now active, paused or off.', {
    environment,
    workflow: workflowId,
    state: v.picklist(ACTIVATION_STATES)
  })
] as const
