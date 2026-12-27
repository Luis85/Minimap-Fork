/**
 * Port „Ein Feld eines Fensters mit der Kopie eines Tickets“ (workflow-board/83): womit `board.show-ticket-copy` die
 * Vorschau eines Feldes auf die Fassung eines Worktrees stellt. Umgesetzt in `src/main/app/ticket-copy-views.ts`.
 */
import type { AbsolutePath, EntryPath } from '../../shared/brands'
import type { Refused } from '../../shared/file-problem'
import type { PaneId } from '../../shared/pane'

/** Ein Feld im Hauptbereich eines Fensters der Umgebung. */
interface TicketCopyField {
  /** Der Schalter „Seite mitsenden“ des Fensters; `false`, solange es noch nichts gemeldet hat. */
  readonly included: boolean
  /** Der Worktree, aus dem das Feld schon die Kopie dieses Tickets zeigt; nicht für eine Datei, die jemand dort selbst öffnete. */
  copyOf(ticket: EntryPath): AbsolutePath | undefined
  /** Beginnt eine Anfrage; die Funktion sagt nach dem Warten, ob das Feld inzwischen anderes meldete. */
  begin(): () => boolean
  /** Liest neu, was das Feld zeigt; eine laufende Anfrage (`begin`) gilt weiter. */
  showAgain(): void
  /** Zeigt ab jetzt das Ticket aus `worktree` und folgt ihm; ohne `worktree` zeigt es keine Kopie mehr. */
  show(ticket: EntryPath, worktree: AbsolutePath | undefined): void
}

export interface TicketCopyViews {
  /** Ohne `windowId` das zuletzt fokussierte Fenster der Umgebung. */
  field(
    environment: AbsolutePath,
    slot: PaneId,
    windowId: string | undefined
  ): TicketCopyField | Refused<'no-window' | 'outside-scope'>
}
