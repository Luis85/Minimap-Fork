/**
 * Welche Schreibaufträge einer Datei noch gelten (dateien/98). Aufträge laufen nacheinander; bleibt die Platte stumm,
 * warten weitere dahinter, und der Nutzer kann inzwischen „Abbrechen“ oder „Verwerfen“ wählen oder weiterschreiben.
 * Darum fragt jeder Auftrag unmittelbar vor dem Schreiben und vor der Rückfrage zum Überschreiben, ob er noch gilt.
 * Ein schon laufendes Schreiben holt niemand zurück. Rein, ohne Oberfläche.
 */

/** Wer den Auftrag gab: der Nutzer oder die Automatik im Feld (`field`), oder das Verlassen, gefragt oder still. */
type OrderKind = 'field' | 'leave' | 'leaveSilent'

/** Was zurückgenommen wird: nach „Abbrechen“ die Aufträge des Verlassens (`leave`), nach „Verwerfen“ alle. */
export type Withdrawal = 'leave' | 'all'
export type Withdraw = (what: Withdrawal) => void

interface Order {
  kind: OrderKind
  /** Der Text im Editor, als der Auftrag kam. */
  text: string
  withdrawn?: Withdrawal
  done: Promise<boolean>
}

interface SaveOrdersHost {
  /** Der Text im Editor. */
  text(): string
  /** „Automatisch speichern“. */
  autoSave(): boolean
}

export function createSaveOrders({ text, autoSave }: SaveOrdersHost) {
  const open = new Set<Order>()
  /** Aufträge des Feldes, von dem dieses den Entwurf übernahm: Seine Kette läuft weiter. */
  let withdrawEarlier: Withdraw | undefined

  /** Das Verlassen sichert ohne „Automatisch speichern“ nur den Text, für den die Antwort galt. */
  function holds(order: Order): boolean {
    if (order.withdrawn === 'all') return false
    if (order.kind === 'field' || (order.kind === 'leaveSilent' && autoSave())) return true
    return !order.withdrawn && order.text === text()
  }

  /** Stellt einen Auftrag an. Fragt das Verlassen für denselben Text noch einmal, gilt der offene Auftrag weiter. */
  function place(kind: OrderKind, write: (holds: () => boolean) => Promise<boolean>): Promise<boolean> {
    const same = [...open].find((order) => order.kind === kind && order.text === text() && holds(order))
    if (same && kind !== 'field') return same.done
    const order: Order = { kind, text: text(), done: Promise.resolve(false) }
    open.add(order)
    order.done = write(() => holds(order)).finally(() => open.delete(order))
    return order.done
  }

  function withdraw(what: Withdrawal): void {
    for (const order of open) if (order.withdrawn !== 'all') order.withdrawn = what
    withdrawEarlier?.(what)
  }

  return {
    place,
    withdraw,
    /** Der Entwurf kam aus einem anderen Feld: Was dort noch ansteht, nimmt dieses mit zurück. */
    follow: (earlier: Withdraw | undefined): void => void (withdrawEarlier = earlier)
  }
}
