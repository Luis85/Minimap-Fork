/**
 * Port „Das Board einrichten“ (workflow-board/81): Konfiguration, Session-Vorlagen und Prüfverlauf einer Umgebung
 * schreiben, ohne Fenster. Umgesetzt in `src/main/workflow/board-settings.ts`; den Dienst gibt es über
 * `EnvironmentServices` unter `boardSettings`, mit den Dateien, wie sein Aufrufer sie sieht.
 */
import type { FileProblem } from '../../shared/file-problem'
import type { ConfigSource, RootProblem, WorkflowConfig } from '../../shared/workflow/model'
import type { ReviewHistoryReply } from '../../shared/workflow/review-history'
import type {
  SeedEntry,
  TemplateContent,
  TemplateDeleteResult,
  TemplateFileOrigin,
  TemplateWriteResult
} from '../../shared/workflow/templates'

/** Wo die Konfiguration nach dem Schreiben liegt und welchen Stand sie hat. */
type ConfigSaved = { kind: 'saved'; source: ConfigSource; revision: string }
/** Sie steht in keiner Datei der Umgebung und ließ sich nicht im Profil speichern. */
type NotSaved = { kind: 'unsaved' }

export type ConfigSave =
  | ConfigSaved
  | { kind: 'changed' }
  | { kind: 'invalid'; problem: RootProblem }
  | NotSaved
  | ({ kind: 'failed' } & FileProblem)

export type ConfigStore =
  | ConfigSaved
  /** Es gibt `.minimap/workflow.json` schon. */
  | { kind: 'exists' }
  /** Der Weg führt hinaus, oder der Aufrufer sieht den Ordner der Tickets nicht. */
  | { kind: 'refused' }
  | NotSaved
  | ({ kind: 'failed' } & FileProblem)

export interface BoardSettings {
  /** Führt Minimap den Prüfverlauf? Aus löscht ihn. */
  setReviewHistory(enabled: boolean): ReviewHistoryReply
  /** Speichert die Konfiguration dort, woher sie kommt, wenn sie noch den Stand `revision` hat. */
  saveConfig(config: WorkflowConfig, revision: string): Promise<ConfigSave>
  /** Legt `.minimap/workflow.json` aus der lokalen Konfiguration an; eine vorhandene bleibt. */
  storeConfigInRepo(): Promise<ConfigStore>
  /** `revision`: `null` legt nur an, sonst schreibt es nur über diesen Stand. */
  saveTemplate(
    origin: TemplateFileOrigin,
    id: string,
    template: TemplateContent,
    revision: string | null
  ): Promise<TemplateWriteResult>
  deleteTemplate(origin: TemplateFileOrigin, id: string, revision: string): Promise<TemplateDeleteResult>
  /** Legt die eingebauten Vorlagen als Dateien an, nie über eine vorhandene. */
  seedTemplates(origin: TemplateFileOrigin): Promise<SeedEntry[]>
}
