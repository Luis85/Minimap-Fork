import type { Withdraw } from './save-orders'

/** Eine bestätigte Entscheidung, deren Wirkung bis zum Wechsel warten kann. */
export interface LeaveDecision {
  save?: () => Promise<boolean>
  finish?: () => void
  /** Der letzte Blick vor dem Wechsel, wenn alles gesichert ist: Ginge doch noch etwas verloren, bleibt alles. */
  holds?: () => boolean
}

/** Was eine offene Datei dem Fenster für die Rückfragen verrät. */
export interface EditGuard {
  /** Die Datei, relativ zur Umgebung. */
  path: string
  /** Der Name der Datei für die Rückfrage. */
  name: string
  /** Es gibt ungespeicherte Änderungen. */
  isDirty(): boolean
  /** Im neuen Feld wurde bereits getippt oder ein Entwurf vollständig übernommen. */
  hasInput?: () => boolean
  /** Die Automatik wartet bei einem Konflikt, einem Schreibfehler zu diesem Entwurf und nach dessen „Verwerfen“. */
  canAutoSave(): boolean
  /**
   * `true`: Nichts ist mehr ungespeichert, auch kein Text, der während des Schreibens kam. Meldungen zeigt die Datei
   * selbst.
   */
  save(): Promise<boolean>
  /** Wie `save`, doch ohne Rückfrage: Hat sich die Datei geändert, bleibt es beim Hinweis. */
  autoSave(): Promise<boolean>
  /**
   * Der Nutzer wählte „Abbrechen“ (`leave`) oder „Verwerfen“ (`all`): Angestellte Schreibaufträge schreiben und fragen
   * nicht mehr. Ein schon laufendes Schreiben endet, wie es endet.
   */
  withdraw?: Withdraw
  /** Erst beim bestätigten Verwerfen der Datei die zugehörige lokale Sicherung entfernen. */
  discardDraft?: () => void
  /** Beim Schließen gilt nur die vorgemerkte Sicherung. Ein Feldwechsel übergibt die Revision an das neue Feld. */
  draftRevision?: (purpose?: 'transfer') => Promise<string | undefined>
  /** Ein neues Feld muss auf den Abgleich der lokalen Sicherung warten, auch wenn bereits alles gespeichert ist. */
  pendingDraft?: () => boolean
  /** Die Änderungen, falls es welche gibt: Entwurf und der Stand, auf dem er beruht. */
  snapshot(): HeldDraft | undefined
}

/** Die ungespeicherten Änderungen einer Ansicht. */
export interface HeldDraft {
  draft: string
  base: { text: string | undefined; hash: string | null }
  /** Der Schreibfehler zu genau diesem Entwurf. Die Rückkehr in den Tab ist keine neue Eingabe. */
  failure?: string
  /** „Verwerfen“ stoppt die Automatik ab der Antwort. Erst nach der Bestätigung entfällt die lokale Sicherung. */
  discarded?: 'pending' | 'confirmed'
  /** Bleibt beim Feldwechsel gleich. Die nächste Eingabe hebt das Verwerfen auch bei gleichem Wortlaut auf. */
  discardedInput?: symbol
  /** Beim Feldwechsel bleibt die verworfene Sicherung erkennbar, auch wenn ihre Revision erst danach feststeht. */
  discardedBackup?: { revision: string | Promise<string | undefined> | undefined }
  /** Nur beim Feldwechsel im selben Fenster. Das neue Feld wartet vor dem nächsten Schreiben auf den neuen Stand. */
  pending?: { text: string; done: Promise<WriteReceipt>; withdraw?: Withdraw }
}

/** Die Schreibantwort des früheren Feldes, bevor es Meldungen der Dateibeobachtung auswertet. */
export interface WriteReceipt {
  /** Text des letzten ausgeführten Auftrags. Beim Feldwechsel konnte noch sein Vorgänger laufen. */
  written: string
  /** Der Auftrag hat die Datei tatsächlich geschrieben. */
  confirmed: boolean
  base: HeldDraft['base'] | undefined
  draft: string
  failure: string
  historyFailed: boolean
  conflict: boolean
  update: import('../../../shared/explorer').FilePreview | undefined
}
