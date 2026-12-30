/**
 * Port „Etwas am Board nachschlagen“ (workflow-board/71): einzelne Fragen zu Ordnern, Vorlagen und dem Prüfverlauf einer
 * Umgebung, ohne Fenster. Umgesetzt in `src/main/workflow/board-lookup.ts`; den Dienst gibt es über
 * `EnvironmentServices` unter `boardLookup`.
 */
import type { AbsolutePath } from '../../shared/brands'
import type { Refused } from '../../shared/file-problem'
import type { RootProblem } from '../../shared/workflow/model'
import type { ReviewHistoryReply } from '../../shared/workflow/review-history'
import type { SeedEntry, TemplateFileOrigin } from '../../shared/workflow/templates'

export interface BoardLookup {
  /** Was gegen diesen Basisordner spricht; `undefined`: Er taugt. */
  rootProblem(root: string): Promise<RootProblem | undefined>
  /** Je Pfad, ob es ihn in der Umgebung gibt. */
  existing(paths: readonly string[]): Promise<Record<string, boolean>>
  /** Welche eingebauten Vorlagen als Dateien entstünden; `outside-scope`, wo der Aufrufer nicht hinsehen darf. */
  templatePlan(origin: TemplateFileOrigin): Promise<SeedEntry[] | Refused<'outside-scope'>>
  /**
   * Welche Datei eines Tickets gilt: die in einem Worktree (`worktree`) oder die im Hauptordner (`undefined`).
   * `outside-scope`: Sie liegt für den Aufrufer in Minimaps Datenordner.
   */
  ticketCopy(
    ticket: string
  ): Promise<
    { worktree: AbsolutePath | undefined; file: string } | Refused<'not-found' | 'outside-scope' | 'credential-file'>
  >
  /** Der Prüfverlauf; `unavailable` auch, wenn die App keinen führt. */
  reviewHistory(): ReviewHistoryReply
}
