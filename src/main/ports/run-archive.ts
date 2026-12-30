/**
 * Port „Abgelegte Läufe“ (checks/07): Was das Laufjournal nicht mehr braucht, steht je Umgebung in einer Datei je Tag, dem
 * Tag, an dem seine Familie zu Ende ging. Eine Familie sind Läufe, die einander aufriefen, neu starteten oder abzweigten;
 * sie liegt beisammen und kommt auch zusammen zurück. Nach `ARCHIVE_DAYS` Tagen ist ein Tag weg.
 */
import type { WorkflowRun } from '../../shared/workflows/journal'

/** So viele Tage bleiben, der heutige mitgezählt. */
export const ARCHIVE_DAYS = 90

export interface EndedFamily {
  /** Wann ihr letzter Lauf endete, in Millisekunden seit 1970. */
  at: number
  runs: readonly WorkflowRun[]
}

export interface RunArchive {
  /** Legt Familien ab; `false`: nicht alle stehen da. Was älter ist als die Frist, gilt als abgelegt und fehlt. */
  add(environment: string, families: readonly EndedFamily[]): boolean
  /** Die Tage mit Läufen (`JJJJ-MM-TT`), der jüngste zuerst. */
  days(environment: string): string[]
  holds(environment: string, day: string, runId: string): boolean
  /** Die Läufe eines Tages, der zuletzt beendete zuerst; Unlesbares fehlt. */
  read(environment: string, day: string): WorkflowRun[]
  /** Die ganze Familie des Laufs. */
  find(environment: string, runId: string): WorkflowRun[] | undefined
  /** Nimmt die Familie des Laufs heraus, wenn sie wieder im Journal steht. */
  drop(environment: string, runId: string): void
}
