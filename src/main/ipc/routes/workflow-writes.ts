/**
 * Was ein Fenster an der Bibliothek der Workflows schreibt (workflow-board/85): je Eintrag die Operation aus
 * `write-the-workflows.ts` am Tor, in der Antwortform, die die Oberfläche kennt. Die Operation nennt nur den neuen Stand;
 * das Dokument dazu liest `workflows.open`. Hat es inzwischen jemand geändert, ist es `changed` wie bisher.
 */
import {
  WORKFLOW_FILE_FIELD,
  WORKFLOW_FILE_REASONS,
  workflowsOpen
} from '../../../shared/agent-api/operations/read-the-workflows'
import {
  WORKFLOW_NEXT_FIELD,
  workflowsArchive,
  workflowsCopy,
  workflowsCreate,
  workflowsImportDraft,
  workflowsPublish,
  workflowsRemove,
  workflowsRename,
  workflowsRestore,
  workflowsSave
} from '../../../shared/agent-api/operations/write-the-workflows'
import type { RefusalDetail } from '../../../shared/agent-api/refusal-detail'
import {
  WORKFLOW_FOLDER,
  type ImportRequest,
  type LibraryProblem,
  type WorkflowDocument
} from '../../../shared/contract/workflows'
import type { WindowConnection } from '../../ports/connection'
import type { AgentOperationParts } from './agent-operations'
import { askExplained } from './gate-answers'

/** Die Dateien, die eine Eingabe nennt. */
interface NamedFiles {
  file: string
  next?: string
}

/** Jeder Grund, den eine Operation der Bibliothek hier geben kann. */
type Reason =
  | keyof (typeof workflowsOpen)['reasons']
  | keyof (typeof workflowsRemove)['reasons']
  | keyof (typeof workflowsPublish)['reasons']
  | keyof (typeof workflowsImportDraft)['reasons']
/** Fragt eine Operation am Tor, die danach Datei und Stand nennt. */
type Ask<Input> = (
  input: Input,
  sender: WindowConnection
) => Promise<
  | { value: Pick<WorkflowDocument, 'file' | 'revision'> }
  | { reason: Reason | 'outside-scope'; detail: RefusalDetail | undefined }
>

/** Wie ein Grund der Operation in der Bibliothek heißt, wenn er dort anders heißt. */
const libraryReason = (reason: Reason | 'outside-scope'): LibraryProblem['reason'] => {
  if (reason === 'outside-scope') return 'outside'
  if (reason === 'library-unreadable') return 'conflict'
  if (reason === 'no-permission' || reason === 'file-locked') return WORKFLOW_FILE_REASONS[reason]
  return reason === 'write-failed' ? 'failed' : reason
}
const nameOf = (entry: string) =>
  entry.startsWith(`${WORKFLOW_FOLDER}/`) ? entry.slice(WORKFLOW_FOLDER.length + 1) : entry

/** Der Grund in den Worten der Bibliothek, mit der Datei, die der Satz der Oberfläche nennt; sonst `other`. */
function problem(
  { reason, detail }: { reason: Reason | 'outside-scope'; detail: RefusalDetail | undefined },
  named: NamedFiles,
  other: string
): LibraryProblem {
  const file = detail?.file
  const field = { [WORKFLOW_FILE_FIELD]: named.file, [WORKFLOW_NEXT_FIELD]: named.next }[detail?.path ?? '']
  const [left] = file?.left ?? []
  return {
    reason: file?.reason ?? libraryReason(reason),
    entry: field ?? (file ? nameOf(file.entry) : other),
    ...(left !== undefined && { created: nameOf(left) })
  }
}

export function workflowWriteRoutes(operations: AgentOperationParts) {
  const askOpen = askExplained(operations, workflowsOpen)
  const askRemove = askExplained(operations, workflowsRemove)
  const askImport = askExplained(operations, workflowsImportDraft)

  /** Das Dokument im Stand, den das Schreiben ergab. */
  async function written(
    { file, revision }: { file: string; revision: string },
    sender: WindowConnection
  ): Promise<WorkflowDocument | LibraryProblem> {
    const opened = await askOpen({ file }, sender)
    if ('reason' in opened) return problem(opened, { file }, WORKFLOW_FOLDER)
    return opened.value.revision === revision ? opened.value : { reason: 'changed', entry: file }
  }
  /** Schreibt und liest das Dokument dazu; `other` nennt der Satz, wenn der Grund keine Datei meint. */
  const saving =
    <Input extends NamedFiles>(ask: Ask<Input>, other: string = WORKFLOW_FOLDER) =>
    async (input: Input, sender: WindowConnection): Promise<WorkflowDocument | LibraryProblem> => {
      const answer = await ask(input, sender)
      return 'reason' in answer ? problem(answer, input, other) : written(answer.value, sender)
    }

  return {
    create: saving(askExplained(operations, workflowsCreate)),
    save: saving(askExplained(operations, workflowsSave)),
    copy: saving(askExplained(operations, workflowsCopy)),
    rename: saving(askExplained(operations, workflowsRename)),
    archive: saving(askExplained(operations, workflowsArchive)),
    publish: saving(askExplained(operations, workflowsPublish)),
    restore: saving(askExplained(operations, workflowsRestore)),
    // Der Dialog bestätigt ein persönliches Paket mit dem Pfad des Ordners, für den der Nutzer es einschaltet.
    importDraft: saving(({ activateFor, ...input }: ImportRequest, sender) => {
      const personal = activateFor === operations.registry.environmentOf(sender)?.path
      return askImport({ ...input, personal }, sender)
    }, ''),
    async remove(
      input: { file: string; revision: string },
      sender: WindowConnection
    ): Promise<{ removed: true } | LibraryProblem> {
      const answer = await askRemove(input, sender)
      return 'reason' in answer ? problem(answer, input, WORKFLOW_FOLDER) : { removed: true }
    }
  }
}
