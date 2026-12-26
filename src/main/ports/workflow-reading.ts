/**
 * Port „Die Workflows eines Projekts lesen“ (workflow-board/73): Bibliothek, Fassungen, Text zum Übertragen und der
 * Zustand als Skill, ohne Fenster. Umgesetzt in `src/main/workflows/reading.ts`; den Dienst gibt es über
 * `EnvironmentServices` unter `workflowReading`.
 *
 * Eine Ablehnung nennt in `entry`, was nicht ging: die Datei aus der Frage oder den Ordner der Bibliothek.
 */
import type {
  ExportRequest,
  ImportSummary,
  LibraryProblem,
  WorkflowDocument,
  WorkflowListing
} from '../../shared/contract/workflows'
import type { Refused } from '../../shared/file-problem'
import type { Language } from '../../shared/i18n'
import type { SkillStatus } from '../../shared/workflows/skill'

export interface WorkflowReading {
  list(): Promise<WorkflowListing | LibraryProblem>
  open(input: { file: string }): Promise<WorkflowDocument | LibraryProblem>
  version(input: { id: string; version: string }): Promise<WorkflowDocument | LibraryProblem>
  /** Was ein Text zum Import braucht; berührt keine Datei. */
  inspect(text: string): ImportSummary | LibraryProblem
  exportFile(input: ExportRequest): Promise<{ text: string } | LibraryProblem>
  /** Ohne `language` in der Sprache der App (S10). */
  skillState(input: {
    id: string
    version: string
    language?: Language
  }): Promise<Exclude<SkillStatus, Refused<'folder-not-open'>>>
}
