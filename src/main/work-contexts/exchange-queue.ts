/**
 * Ein Austausch je Arbeitskopie zur Zeit (Ticket 67/68, Prüfung S-69). Zwei Fenster können dieselbe
 * Datei zugleich exportieren oder importieren. Läsen beide Vorschau und offenen Versuch, bevor der erste
 * fertig ist, verwürfe oder übernähme der zweite den Versuch des ersten. Deshalb laufen Berechnung und
 * Schreiben eines Austauschs je Stand und Arbeitskopie nacheinander: Der zweite liest danach die neue Datei
 * und hält an der veränderten Bindung (`file`) an.
 */
const queues = new Map<string, Promise<unknown>>()

/** Führt `work` erst aus, wenn jeder frühere Austausch derselben Datei beendet ist. */
export function oneExchangeAtATime<T>(id: string, checkoutId: string, work: () => Promise<T>): Promise<T> {
  const key = `${id}\u0000${checkoutId}`
  const before = queues.get(key) ?? Promise.resolve()
  const run = before.then(work)
  const tail = run.then(
    () => undefined,
    () => undefined
  )
  queues.set(key, tail)
  void tail.then(() => {
    if (queues.get(key) === tail) queues.delete(key)
  })
  return run
}
