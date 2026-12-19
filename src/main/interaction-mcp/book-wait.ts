/**
 * Das Warten von wait_for_response am Buch (`book-controller.ts`): auf die
 * nächste Änderung, das Ende der Frist oder den Abbruch, was zuerst kommt.
 */
export function nextChange(watchers: Set<() => void>, ms: number, signal: AbortSignal): Promise<void> {
  return new Promise((done) => {
    const finish = () => {
      clearTimeout(timer)
      watchers.delete(finish)
      signal.removeEventListener('abort', finish)
      done()
    }
    const timer = setTimeout(finish, Math.max(ms, 0))
    watchers.add(finish)
    signal.addEventListener('abort', finish, { once: true })
  })
}
