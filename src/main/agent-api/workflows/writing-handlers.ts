/**
 * Die Handler von „Die Workflows eines Projekts schreiben“ (workflow-board/85), alle über den Dienst `workflowWriting` der
 * geprüften Umgebung. Hier steht nur, wie Antworten und Ablehnungen heißen.
 */
import type { AgentCall } from '../../../shared/agent-api/define-operation'
import { WORKFLOW_FILE_FIELD } from '../../../shared/agent-api/operations/read-the-workflows'
import * as ops from '../../../shared/agent-api/operations/write-the-workflows'
import type { RefusalDetail } from '../../../shared/agent-api/refusal-detail'
import { WORKFLOW_FOLDER, type LibraryProblem, type WorkflowDocument } from '../../../shared/contract/workflows'
import { FILE_REASONS, type FileReason } from '../../../shared/file-problem'
import type { EnvironmentServices, KernelServices } from '../../ports/environment-services'
import type { WorkflowWriting } from '../../ports/workflow-writing'
import { callerScope, type OperationHandler } from '../gate'

export interface WorkflowWritingHandlerParts {
  services: EnvironmentServices<Pick<KernelServices, 'workflowWriting'>>
}

/** Die Dateien, die eine Eingabe nennt. */
interface NamedFiles {
  file: string
  next?: string | undefined
}

/** Wie ein Grund der Bibliothek in der Agenten-API heißt, wenn er dort anders heißt. */
const RENAMED: Partial<Record<LibraryProblem['reason'], string>> = {
  outside: 'outside-scope',
  conflict: 'library-unreadable'
}

const isFileReason = (reason: string): reason is FileReason => (FILE_REASONS as readonly string[]).includes(reason)
const inLibrary = (name: string) => (name === WORKFLOW_FOLDER ? name : `${WORKFLOW_FOLDER}/${name}`)

/** Welches Feld die Datei nannte. Stehen in beiden Feldern gleiche Namen, ist `exists` eine Sache des neuen. */
function fieldOf(reason: string, entry: string, { file, next }: NamedFiles): string | undefined {
  if (entry === next && (entry !== file || reason === 'exists')) return ops.WORKFLOW_NEXT_FIELD
  return entry === file ? WORKFLOW_FILE_FIELD : undefined
}

/** Was zu korrigieren ist: das Feld der Eingabe und, wenn eine Datei nicht ging, sie selbst. Nach draußen nennt sie nichts. */
function detailOf({ reason, entry, created }: LibraryProblem, { file, next }: NamedFiles): RefusalDetail | undefined {
  const path = fieldOf(reason, entry, { file, next })
  const refused = entry !== '' && reason !== 'outside' && isFileReason(reason)
  if (path === undefined && !refused) return undefined
  return {
    ...(path !== undefined && { path }),
    ...(refused && {
      file: { reason, entry: inLibrary(entry), ...(created !== undefined && { left: [inLibrary(created)] }) }
    })
  }
}

/** Die Ablehnung mit einem Grund der Operation; was sie nicht nennt, ließ sich nicht lesen oder schreiben. */
function refused<R extends string>(
  { reasons }: { readonly reasons: Readonly<Record<R | 'write-failed', unknown>> },
  problem: LibraryProblem,
  named: NamedFiles
) {
  const said = RENAMED[problem.reason] ?? problem.reason
  const own = Object.hasOwn(reasons, said) || said === 'outside-scope'
  const detail = detailOf(problem, named)
  return { reason: (own ? said : 'write-failed') as R | 'write-failed' | 'outside-scope', ...(detail && { detail }) }
}

const isProblem = (answer: object): answer is LibraryProblem => 'reason' in answer && 'entry' in answer

/** Der neue Stand der Datei, nie das ganze Dokument. */
const savedOf = ({ file, revision, definition: { id, version } }: WorkflowDocument) => ({
  ...{ file, revision, id },
  ...(version !== undefined && { version })
})

export function workflowWritingHandlers({ services }: WorkflowWritingHandlerParts) {
  type Input<Op extends AgentCall> = Parameters<OperationHandler<Op>['run']>[0]['input']
  type Answer<Op extends AgentCall> = Awaited<ReturnType<OperationHandler<Op>['run']>>
  /** Ein Handler über dem Dienst der geprüften Umgebung; `value` macht aus dem Geschriebenen die Antwort. */
  function over<Op extends AgentCall, Done extends object>(
    operation: Op,
    change: (workflows: WorkflowWriting, input: Input<Op>) => Promise<Done | LibraryProblem>,
    value: (done: Exclude<Done, LibraryProblem>, input: Input<Op>) => object
  ): OperationHandler<Op> {
    return {
      scope: callerScope,
      run: ({ caller, scope: { environment }, input }) =>
        services.use('workflowWriting', { caller, environment }, async (workflows) => {
          const done = await change(workflows, input)
          const answer = isProblem(done)
            ? refused(operation as never, done, input as NamedFiles)
            : { ok: true as const, value: value(done as Exclude<Done, LibraryProblem>, input) }
          return answer as Answer<Op>
        })
    }
  }

  return {
    'workflows.create': over(ops.workflowsCreate, (workflows, input) => workflows.create(input), savedOf),
    'workflows.save': over(ops.workflowsSave, (workflows, input) => workflows.save(input), savedOf),
    'workflows.copy': over(ops.workflowsCopy, (workflows, input) => workflows.copy(input), savedOf),
    'workflows.rename': over(ops.workflowsRename, (workflows, input) => workflows.rename(input), savedOf),
    'workflows.archive': over(ops.workflowsArchive, (workflows, input) => workflows.archive(input), savedOf),
    'workflows.remove': over(
      ops.workflowsRemove,
      (workflows, { file, revision }) => workflows.remove({ file, revision }),
      (_done, { file }) => ({ file })
    ),
    'workflows.publish': over(ops.workflowsPublish, (workflows, input) => workflows.publish(input), savedOf),
    'workflows.restore': over(ops.workflowsRestore, (workflows, input) => workflows.restore(input), savedOf),
    'workflows.import-draft': over(
      ops.workflowsImportDraft,
      (workflows, { personal = false, ...input }) => workflows.importDraft({ ...input, personal }),
      savedOf
    )
  } as const
}
