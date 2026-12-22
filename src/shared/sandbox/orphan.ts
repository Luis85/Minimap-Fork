/** Verwaiste Sandboxes (ADR 0045, Entscheidungen 11 und 14): was die Startseite über sie zeigt. */
import type { KeepGap, KeepRefusal } from './keeping'
import type { DeletionRefusal } from './deletion'

/** Eine Sandbox aus einem früheren Lauf, die das Aufräumen beim Start stehen ließ. */
export interface OrphanedSandbox {
  path: string
  name: string
  createdAt: number
  /** Ein Löschen scheiterte: „Nicht gelöscht“ statt „Verwaist“. */
  notDeleted: boolean
}

/** `cancelled`: Der Nutzer schloss die Wahl des Orts. */
export type OrphanKeepReply =
  | { kept: true; path: string; gaps: KeepGap[] }
  | { cancelled: true }
  | { reason: KeepRefusal }

export type OrphanRemoveReply = { deleted: true } | { reason: DeletionRefusal }
