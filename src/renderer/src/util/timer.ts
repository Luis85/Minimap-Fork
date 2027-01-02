import { untilAborted } from '../../../shared/util/until-aborted'

/**
 * Ein Zeitgeber, den die Rückgabe abbricht: das `setTimer` der Abläufe, die ihn in Tests durch
 * einen eigenen ersetzen (`createCanvasDocument`, `createTextEdit`).
 */
export function cancelableTimer(fn: () => void, ms: number): () => void {
  const id = setTimeout(fn, ms)
  return () => clearTimeout(id)
}

/** Nur beim Lesen. Ein Fehler oder eine verspätete Antwort liefert keinen Wert.
 * Nach einer blockierten Ereignisschleife kann die Antwort noch vor dem Zeitgeber eintreffen. */
export async function readInTime<T>(read: () => Promise<T>, ms: number) {
  const until = performance.now() + ms
  const clock = new AbortController()
  const cancel = cancelableTimer(() => clock.abort(), ms)
  try {
    const value = await untilAborted<T | undefined>(read(), clock.signal, undefined)
    return performance.now() < until ? value : undefined
  } finally {
    cancel()
  }
}
