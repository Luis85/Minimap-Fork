/**
 * Was in einem offenen Ordner von selbst beginnen darf (E312, remote-control/504). Zeigt ihn ein Fenster, alles, was die
 * Regeln der Zustellung erlauben. Ohne Fenster, etwa unter `minimap serve`, nur was der Nutzer gerade selbst auslöste:
 * eine Nachricht, die er in dieser Zustellung schickte (`send`), oder ein Auftrag, den er selbst startete.
 *
 * - **Belegt durch den Weg, nicht durch das Feld:** Wer schreibt, meldet die Kennung nach dem Veröffentlichen. Der
 *   Absender `human:owner` allein genügt nicht; auch eine Zustellung des Workflows trägt ihn.
 * - **Nur im Speicher:** Nach einem Neustart oder dem Schließen des Ordners wartet Liegendes wieder auf den Nutzer. Im
 *   Journal steht der Auftrag weiter als wartend, darum liest ihn auch eine ältere App, und mit einem Fenster beginnt er.
 * - **Der mitgelieferte Agent** hat keine Zustellung, nur Nachrichten; für ihn gilt dasselbe je Nachricht (`mayBegin`).
 * - **Ein Tipp, ein Lauf:** Erlaubt ist nur der nächste Versuch. Eine Fortsetzung derselben Nachricht und ein weiterer
 *   Versuch brauchen einen neuen Tipp.
 */
import { waiting } from './chain-controls'
import type { DeliveryRecord } from './delivery-journal'

export interface DeliveryStarts {
  /** Dieser Auftrag wartet auf den Nutzer, obwohl er sonst an der Reihe sein könnte. */
  holds(row: DeliveryRecord, rows: Iterable<DeliveryRecord>): boolean
  /** Der Nutzer löste diesen Auftrag selbst aus, oder ein Fenster zeigt den Ordner. */
  permits(row: DeliveryRecord, rows: Iterable<DeliveryRecord>): boolean
  /** Der Nutzer startet diese Aufträge selbst. */
  tapped(rows: readonly DeliveryRecord[]): void
}

export function createDeliveryStarts(shown: () => boolean) {
  const sent = new Set<string>()
  /** Nachrichten an den mitgelieferten Agenten, die der Nutzer selbst startete. */
  const begun = new Set<string>()
  /** Je Auftrag, bei welchem Stand der Versuche der Nutzer ihn startete. */
  const attempts = new Map<string, number>()

  function permitted(row: DeliveryRecord, rows: Iterable<DeliveryRecord>): boolean {
    if (shown() || attempts.get(row.id) === row.attempt) return true
    if (row.attempt > 0) return false
    const ranBefore = (other: DeliveryRecord) =>
      other.messageId === row.messageId && other.recipient === row.recipient && other.attempt > 0
    return sent.has(row.messageId) && ![...rows].some(ranBefore)
  }

  return {
    permits: permitted,
    holds: (row, rows) => waiting(row) && !permitted(row, rows),
    tapped(rows) {
      for (const { id, attempt } of rows) attempts.set(id, attempt)
    },
    /** Der Nutzer schickte diese Nachricht gerade selbst. */
    send: (messageId: string): void => void sent.add(messageId),
    /** Der Nutzer startet diese Nachricht an den mitgelieferten Agenten; Aufträge an andere bleiben, wie sie sind. */
    begin: (messageId: string): void => void begun.add(messageId),
    mayBegin: (messageId: string): boolean => shown() || sent.has(messageId) || begun.has(messageId),
    /** Der Ordner ist zu: Was bis dahin nicht begann, liegt. */
    forget(): void {
      sent.clear()
      begun.clear()
      attempts.clear()
    }
  } satisfies DeliveryStarts & Record<string, unknown>
}
