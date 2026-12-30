/**
 * Dieselbe Frage nie mehrfach zugleich (remote-control/313): Läuft sie schon, wartet eine neue das Ende ab und fragt
 * dann frisch; alle, die inzwischen dazukommen, teilen sich diese eine Antwort. Eine schon laufende teilt niemand: Sie
 * könnte vor der Änderung begonnen haben, nach der jemand fragt.
 */
import { createSerially } from './serially'

/** Je `key` läuft höchstens ein `run`; `kind` trennt Fragen, deren Antworten verschieden sind. */
type OneAtATime<T> = (key: string, kind: string, run: () => Promise<T>) => Promise<T>

export function createOneAtATime<T>(): OneAtATime<T> {
  const serially = createSerially()
  const waiting = new Map<string, Promise<T>>()
  return (key, kind, run) => {
    const id = `${kind}\0${key}`
    const known = waiting.get(id)
    if (known) return known
    const asked = serially(key, () => {
      waiting.delete(id)
      return run()
    })
    waiting.set(id, asked)
    return asked
  }
}
