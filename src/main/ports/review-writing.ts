/**
 * Port „Zur Prüfung eines Tickets schreiben“ (workflow-board/82): Belege, Prüfablauf, Prüfnotizen, Auftrag,
 * Entscheidungen zu Zusatzänderungen und ein Bug aus der Prüfung, ohne Fenster. Umgesetzt in
 * `src/main/workflow/review-writing.ts`; den Dienst gibt es über `EnvironmentServices` unter `reviewWriting`.
 *
 * Liegt das Ticket für den Aufrufer in Minimaps Datenordner, kommt `outside-scope`, und nichts ist geschrieben. Den Autor
 * einer Notiz setzt der Dienst aus seinem Aufrufer; keine Methode nimmt ihn.
 */
import type { Refused } from '../../shared/file-problem'
import type { ExtraChoice, ExtraScope } from '../../shared/workflow/extra-changes'
import type { EvidenceChange, EvidenceReply } from '../../shared/workflow/point-evidence'
import type { BugRequest } from '../../shared/workflow/review-bug'
import type { ReviewNoteChange, ReviewNotes } from '../../shared/workflow/review-notes'
import type { RunbookReply, RunbookStep } from '../../shared/workflow/runbook'

type Closed = Refused<'outside-scope' | 'credential-file'>

export interface ReviewWriting {
  /** Legt das Bug-Ticket an; dieselbe `requestId` ergibt noch einmal dasselbe. `asset`: Ein Beleg ist nicht lesbar. */
  reportBug(
    request: BugRequest
  ): Promise<{ path: string } | Refused<'changed' | 'invalid' | 'asset' | 'failed'> | Closed>
  /** Ändert die Belege eines Prüfpunkts und nennt alle danach. */
  changeEvidence(change: EvidenceChange): Promise<EvidenceReply | Closed>
  /** Speichert die Entscheidung zu einer Änderung außerhalb des Auftrags; ein Einwand kommt in den Prüfverlauf. */
  chooseExtra(scope: ExtraScope, choice: ExtraChoice): Promise<'saved' | Refused<'invalid' | 'failed'> | Closed>
  /** Speichert alle Schritte, wenn der Prüfablauf noch die Fassung `version` hat. */
  saveRunbook(ticket: string, version: string, steps: RunbookStep[]): Promise<RunbookReply | Refused<'failed'> | Closed>
  /** Ändert Prüfnotizen und nennt alle danach. Bricht `signal` ab, bevor feststeht, wo sie liegen, schreibt niemand. */
  changeNotes(
    ticket: string,
    change: ReviewNoteChange,
    asked: { readonly signal: AbortSignal }
  ): Promise<ReviewNotes | Refused<'changed' | 'invalid' | 'unavailable'> | Closed>
  /**
   * Hält den Auftrag fest. `recorded`: Es gibt danach einen. Sonst sagt `because`, warum nicht: Das Ticket braucht keinen,
   * oder die Arbeit hat schon begonnen; dann hält ihn nur noch der Mensch fest (E318).
   */
  beginAssignment(
    ticket: string,
    revision: string
  ): Promise<
    | { recorded: true }
    | { recorded: false; because: 'not-needed' | 'work-began' }
    | Refused<'not-found' | 'changed' | 'failed'>
    | Closed
  >
}
