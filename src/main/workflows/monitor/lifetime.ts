/**
 * Wie lange ein Laufmonitor lebt (workflow-board/77): Mit seiner Umgebung endet er erst, wenn kein Auftrag mehr
 * unterwegs ist und kein Aufruf mehr wartet, etwa auf einen Eingreifer oder den Anspruch an einem Pull Request. Öffnet
 * die Umgebung vorher wieder, führt derselbe Monitor sie weiter. Ist er am Ende, beginnt er nichts mehr: Dann hält ein
 * neuer die Läufe, und ein Stoppen erreichte den alten nicht.
 */
export function createLifetime(busy: () => boolean) {
  let calls = 0
  /** Die Umgebung ist zu; der Rückruf meldet das Ende. */
  let closing: (() => void) | undefined
  let ended = false

  /** Nach jedem Aufruf und jedem Auftrag: War es der letzte, endet ein Monitor, dessen Umgebung zu ist. */
  function settled(): void {
    if (!closing || calls > 0 || busy()) return
    const done = closing
    closing = undefined
    ended = true
    done()
  }
  return {
    settled,
    ended: () => ended,
    /** Zählt jeden Aufruf mit, solange er wartet. */
    counted:
      <Args extends unknown[], Result>(call: (...args: Args) => Promise<Result>) =>
      async (...args: Args): Promise<Result> => {
        calls += 1
        try {
          return await call(...args)
        } finally {
          calls -= 1
          settled()
        }
      },
    /** Die Umgebung schließt; `done` meldet das Ende, sofort oder nach dem letzten Aufruf und Auftrag. */
    close(done: () => void): void {
      closing = done
      settled()
    },
    /** Sie öffnet wieder, bevor er am Ende war. */
    reopen(): void {
      closing = undefined
    }
  }
}
