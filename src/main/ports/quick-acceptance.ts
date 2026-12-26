/**
 * Port „Schnelle Abnahme“ einer Umgebung (workflow-board/75): nimmt ein Ticket ab und nimmt die Abnahme mit ihrem Token
 * zurück, ohne Fenster und ohne Verbindung. Umgesetzt in `src/main/workflow/quick-accept.ts`, geholt über
 * `EnvironmentServices` unter `quickAcceptance`.
 *
 * Ein Token gilt 15 Sekunden ab der Abnahme, genau einmal, nur in dieser Umgebung und für jeden Aufrufer, der es kennt
 * (workflow-board/82). Der Text des Tickets von vor der Abnahme bleibt im Dienst. Mit der Umgebung
 * endet beides. Ist sie nicht offen, lebt der Dienst nur für den laufenden Aufruf: Das Token ist danach `expired`.
 */
import type { EntryPath } from '../../shared/brands'
import type { Refused } from '../../shared/file-problem'
import type { Ticket } from '../../shared/workflow/model'

interface QuickAccepted {
  ticket: Ticket
  token: string
  /** Bis wann das Token gilt, in Millisekunden seit 1970. */
  expiresAt: number
}

export interface QuickAcceptance {
  /**
   * Nimmt das Ticket ab, wenn es noch die Fassung `hash` hat. `allowed` prüft unmittelbar vor dem Schreiben, was sonst
   * dafür nötig ist (`verifiedQuick`). `confirm`: Es geht nur über den Dialog.
   */
  accept(
    path: EntryPath,
    hash: string,
    allowed: (ticket: Ticket) => Promise<boolean>
  ): Promise<QuickAccepted | Refused<'confirm' | 'changed' | 'failed'>>
  /**
   * Stellt den Text von vor der Abnahme wieder her. `changed`: Das Ticket ist inzwischen ein anderes, oder eine andere
   * Fassung gilt; dann bleibt es, wie es ist. `expired` auch, wenn der Aufrufer das Ticket nicht sehen darf. Das Token ist mit dem Versuch verbraucht, gleich wie er ausgeht.
   */
  undo(token: string): Promise<{ ticket: Ticket } | Refused<'expired' | 'changed' | 'failed'>>
}
