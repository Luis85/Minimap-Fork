/**
 * Die Handler von „Die Workflows eines Projekts lesen“ (workflow-board/73). Gelesen wird über den Dienst
 * `workflowReading` der Umgebung; hier steht nur die Form der Antwort.
 */
import {
  WORKFLOW_FILE_FIELD,
  WORKFLOW_FILE_REASONS,
  workflowsExportFile,
  workflowsInspect,
  workflowsList,
  workflowsOpen,
  workflowsVersion,
  type workflowsSkillState
} from '../../../shared/agent-api/operations/read-the-workflows'
import type { AbsolutePath } from '../../../shared/brands'
import type { Caller } from '../../../shared/agent-api/caller'
import type { LibraryProblem } from '../../../shared/contract/workflows'
import type { EnvironmentServices, KernelServices } from '../../ports/environment-services'
import type { WorkflowReading } from '../../ports/workflow-reading'
import { callerScope, type OperationHandler } from '../gate'

export interface WorkflowReadingHandlerParts {
  services: EnvironmentServices<Pick<KernelServices, 'workflowReading'>>
}

/**
 * Der Wert oder ein Grund der Operation. `LibraryProblem` kennt auch die Gründe des Schreibens; beim Lesen kommen sie
 * nicht vor und hießen `other`. Einige heißen im Katalog anders (`WORKFLOW_FILE_REASONS`). Meint der Grund die Datei der Eingabe (`file`), sagt es die Einzelheit.
 */
function answerOf<T extends object, R extends string>(
  { reasons }: { readonly reasons: Readonly<Record<R, unknown>> },
  other: R,
  answer: T | LibraryProblem,
  file?: string
) {
  if (!('reason' in answer && 'entry' in answer)) return { ok: true as const, value: answer as T }
  const { reason: said, entry } = answer
  const named = Object.entries(WORKFLOW_FILE_REASONS).find(([, plain]) => plain === said)?.[0] ?? said
  const own = (Object.keys(reasons) as R[]).find((one) => one === named)
  if (said === 'credential-file') return { reason: said }
  const reason = said === 'outside' ? ('outside-scope' as const) : (own ?? other)
  return entry === file ? { reason, detail: { path: WORKFLOW_FILE_FIELD } } : { reason }
}

export function workflowReadingHandlers({ services }: WorkflowReadingHandlerParts) {
  const ask = <T>(
    { caller, scope: { environment } }: { caller: Caller; scope: { environment: AbsolutePath } },
    run: (workflows: WorkflowReading) => Promise<T>
  ) => services.use('workflowReading', { caller, environment }, run)

  const list: OperationHandler<typeof workflowsList> = {
    scope: callerScope,
    run: (call) => ask(call, async (workflows) => answerOf(workflowsList, 'failed', await workflows.list()))
  }
  const open: OperationHandler<typeof workflowsOpen> = {
    scope: callerScope,
    run: (call) =>
      ask(call, async (workflows) =>
        answerOf(workflowsOpen, 'failed', await workflows.open(call.input), call.input.file)
      )
  }
  const version: OperationHandler<typeof workflowsVersion> = {
    scope: callerScope,
    run: (call) =>
      ask(call, async (workflows) => answerOf(workflowsVersion, 'failed', await workflows.version(call.input)))
  }
  const inspect: OperationHandler<typeof workflowsInspect> = {
    scope: callerScope,
    run: (call) =>
      ask(call, async (workflows) => answerOf(workflowsInspect, 'invalid', workflows.inspect(call.input.text)))
  }
  const exportFile: OperationHandler<typeof workflowsExportFile> = {
    scope: callerScope,
    run: (call) =>
      ask(call, async (workflows) =>
        answerOf(workflowsExportFile, 'failed', await workflows.exportFile(call.input), call.input.file)
      )
  }
  const skillState: OperationHandler<typeof workflowsSkillState> = {
    scope: callerScope,
    run: (call) =>
      ask(call, async (workflows) => {
        const state = await workflows.skillState(call.input)
        const value =
          'reason' in state
            ? { name: null, targets: [], removable: state.removable }
            : { name: state.name, targets: state.targets, removable: [] }
        return { ok: true, value }
      })
  }
  return {
    'workflows.list': list,
    'workflows.open': open,
    'workflows.version': version,
    'workflows.inspect': inspect,
    'workflows.export-file': exportFile,
    'workflows.skill-state': skillState
  } as const
}
