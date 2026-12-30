/** Wie lange ein Weg, der schließt, auf ein Schreiben wartet; danach entscheidet der Nutzer. Rein, ohne Oberfläche. */

/** Wie lange das Sichern beim Schließen höchstens dauern darf, bevor die Rückfrage kommt. */
export const LEAVE_SAVE_MS = 3_000

/**
 * Wartet höchstens `LEAVE_SAVE_MS` auf `work`, sonst `'late'`. Solange `asking` gilt, liest der Nutzer eine Rückfrage,
 * etwa vor dem Überschreiben: Diese Zeit zählt nicht.
 */
export async function withinLeave<T>(work: Promise<T>, asking: () => boolean): Promise<T | 'late'> {
  let timer: ReturnType<typeof setTimeout> | undefined
  const late = new Promise<'late'>((resolve) => {
    const wait = (): void => {
      timer = setTimeout(() => (asking() ? wait() : resolve('late')), LEAVE_SAVE_MS)
    }
    wait()
  })
  return Promise.race([work, late]).finally(() => clearTimeout(timer))
}
