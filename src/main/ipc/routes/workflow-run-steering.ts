/**
 * Wie ein Fenster einen Lauf steuert (workflow-board/91): Der eine Eintrag `control` ruft je Art ihre Operation aus
 * `steer-a-workflow-run.ts` am Tor, in der Antwortform, die die Oberfläche kennt.
 */
import {
  workflowsAnswer,
  workflowsCancel,
  workflowsCompensate,
  workflowsFork,
  workflowsIntercept,
  workflowsPause,
  workflowsReconcile,
  workflowsRestart,
  workflowsResume,
  workflowsRetry,
  workflowsStop
} from '../../../shared/agent-api/operations/steer-a-workflow-run'
import type { RunControl, RunReason } from '../../../shared/contract/workflow-runs'
import type { WindowConnection } from '../../ports/connection'
import type { AgentOperationParts } from './agent-operations'
import { askAboutRuns } from './workflow-run-answers'

const STEERING = {
  pause: workflowsPause,
  resume: workflowsResume,
  stop: workflowsStop,
  cancel: workflowsCancel,
  restart: workflowsRestart,
  fork: workflowsFork,
  compensate: workflowsCompensate,
  answer: workflowsAnswer,
  retry: workflowsRetry,
  reconcile: workflowsReconcile,
  intercept: workflowsIntercept
} as const satisfies Record<RunControl['kind'], object>

export const steerWorkflowRun =
  (operations: AgentOperationParts) =>
  ({ kind, ...input }: RunControl, sender: WindowConnection): Promise<{ runId: string } | { reason: RunReason }> =>
    // Jede Art hat im Vertrag dieselben Felder wie ihre Operation; das Tor prüft sie noch einmal.
    askAboutRuns(operations, STEERING[kind])(input as never, sender)
