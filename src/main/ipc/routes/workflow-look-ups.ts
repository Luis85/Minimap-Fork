/**
 * Was ein Fenster in der Bibliothek der Workflows liest (workflow-board/73): je Eintrag die Operation aus
 * `read-the-workflows.ts` am Tor, in der Antwortform, die die Oberfläche kennt.
 */
import {
  WORKFLOW_FILE_FIELD,
  WORKFLOW_FILE_REASONS,
  workflowsExportFile,
  workflowsInspect,
  workflowsList,
  workflowsOpen,
  workflowsSkillState,
  workflowsVersion
} from '../../../shared/agent-api/operations/read-the-workflows'
import type { ExportRequest, LibraryProblem } from '../../../shared/contract/workflows'
import type { SkillStatus } from '../../../shared/workflows/skill'
import type { WindowConnection } from '../../ports/connection'
import { WORKFLOW_FOLDER } from '../../workflows'
import type { AgentOperationParts } from './agent-operations'
import { askOperation, askWithField } from './gate-answers'

type SkillInput = Parameters<ReturnType<typeof askOperation<typeof workflowsSkillState>>>[0]

type Said = LibraryProblem['reason'] | 'outside-scope' | keyof typeof WORKFLOW_FILE_REASONS
const OWN_WORDS: Readonly<Partial<Record<Said, LibraryProblem['reason']>>> = {
  'outside-scope': 'outside',
  ...WORKFLOW_FILE_REASONS
}

/** Der Grund in den Worten der Bibliothek, mit dem Eintrag, den der Satz der Oberfläche nennt. */
const problem = (
  { reason, field }: { reason: Said; field?: string | undefined },
  file: string,
  entry: string
): LibraryProblem => ({
  reason: OWN_WORDS[reason] ?? (reason as LibraryProblem['reason']),
  entry: field === WORKFLOW_FILE_FIELD ? file : entry
})

export function workflowLookUpRoutes(operations: AgentOperationParts) {
  const askList = askWithField(operations, workflowsList)
  const askOpen = askWithField(operations, workflowsOpen)
  const askVersion = askWithField(operations, workflowsVersion)
  const askInspect = askWithField(operations, workflowsInspect)
  const askExport = askWithField(operations, workflowsExportFile)
  const askSkill = askOperation(operations, workflowsSkillState)
  return {
    list: async (_input: undefined, sender: WindowConnection) => {
      const answer = await askList({}, sender)
      return 'reason' in answer ? problem(answer, '', WORKFLOW_FOLDER) : answer
    },
    open: async (input: { file: string }, sender: WindowConnection) => {
      const answer = await askOpen(input, sender)
      return 'reason' in answer ? problem(answer, input.file, WORKFLOW_FOLDER) : answer
    },
    version: async (input: { id: string; version: string }, sender: WindowConnection) => {
      const answer = await askVersion(input, sender)
      return 'reason' in answer ? problem(answer, '', WORKFLOW_FOLDER) : answer
    },
    inspect: async (input: { text: string }, sender: WindowConnection) => {
      const answer = await askInspect(input, sender)
      return 'reason' in answer ? problem(answer, '', '') : answer
    },
    exportFile: async (input: ExportRequest, sender: WindowConnection) => {
      const answer = await askExport(input, sender)
      if (!('reason' in answer)) return answer
      // Zu groß ist hier der fertige Text, nicht die Bibliothek.
      return problem(answer, input.file, answer.reason === 'too-large' ? '' : WORKFLOW_FOLDER)
    },
    skillState: async (input: SkillInput, sender: WindowConnection): Promise<SkillStatus> => {
      if (!operations.registry.environmentOf(sender)) return { reason: 'folder-not-open' }
      const { name, targets, removable } = await askSkill(input, sender)
      return name === null ? { reason: 'not-published', removable } : { name, targets }
    }
  }
}
