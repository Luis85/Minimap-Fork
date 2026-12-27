/**
 * Port „Die Prüfung eines Tickets lesen“ (workflow-board/79): was zur Prüfung eines Tickets gespeichert ist, ohne
 * Fenster. Umgesetzt in `src/main/workflow/review-reading.ts`; den Dienst gibt es über `EnvironmentServices` unter
 * `reviewReading`.
 *
 * Jede Frage nennt das Ticket mit seinem Pfad. Liegt es für den Aufrufer in Minimaps Datenordner, kommt
 * `outside-scope`. Der Besitzer sieht jedes.
 */
import type { Refused } from '../../shared/file-problem'
import type { Assignment } from '../../shared/workflow/assignment'
import type { ExtraChoice, ExtraScope } from '../../shared/workflow/extra-changes'
import type { IndependentState } from '../../shared/workflow/independent-review'
import type { PointEvidence } from '../../shared/workflow/point-evidence'
import type { ReturnSnapshot } from '../../shared/workflow/return-history'
import type { ReviewNotes } from '../../shared/workflow/review-notes'
import type { RunbookStep } from '../../shared/workflow/runbook'

type Closed = Refused<'outside-scope' | 'credential-file'>

/** Gilt die Frage nach einem `await` noch? Bricht `signal` ab, liest der Dienst nicht weiter. */
interface Asked {
  readonly signal: AbortSignal
}

export interface ReviewReading {
  evidence(ticket: string): Promise<{ entries: PointEvidence[] } | Refused<'invalid' | 'failed'> | Closed>
  /** Die Bytes einer Datei der Belege; `mimeType` nur für ein Bild. */
  asset(
    ticket: string,
    id: string
  ): Promise<
    { data: Uint8Array; mimeType: string | undefined } | Refused<'missing' | 'changed' | 'invalid' | 'failed'> | Closed
  >
  extraChoices(scope: ExtraScope): Promise<ExtraChoice[] | Refused<'unavailable'> | Closed>
  returns(ticket: string, asked: Asked): Promise<{ entries: ReturnSnapshot[] } | Refused<'unavailable'> | Closed>
  /** Die seit der Rückgabe `id` geänderten Dateien; `null`: nicht vergleichbar. */
  changedSince(question: { ticket: string; id: string; head: string }, asked: Asked): Promise<string[] | null | Closed>
  independent(ticket: string): Promise<IndependentState | Closed>
  runbook(
    ticket: string
  ): Promise<{ steps: RunbookStep[]; version: string } | Refused<'invalid' | 'unavailable'> | Closed>
  notes(ticket: string, asked: Asked): Promise<ReviewNotes | Refused<'invalid' | 'unavailable'> | Closed>
  design(ticket: string): Promise<{ path: string; hash: string } | null | Closed>
  assignment(ticket: string): Promise<{ original: Assignment | null; current: Assignment | null } | Closed>
}
