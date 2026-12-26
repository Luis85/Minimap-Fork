/**
 * Die offenen Rücknahmen einer Umgebung (workflow-board/75): je Token, was zurückzunehmen wäre, für eine Frist. Wer das
 * Token hat, darf es einlösen (workflow-board/82). Was abläuft, geht von selbst; nach `dispose` ist nichts mehr da und
 * nichts kommt dazu.
 */
import { randomUUID } from 'node:crypto'
import type { Disposable } from '../ports/disposable'

/** Die Zeit; ein Test reicht seine eigene ein. */
interface TakeBackClock {
  now(): number
  after(ms: number, run: () => void): Disposable
}

/** Die Uhr des Systems. Ein wartender Ablauf hält den Prozess nicht am Leben. */
export const systemClock: TakeBackClock = {
  now: () => Date.now(),
  after(ms, run) {
    const timer = setTimeout(run, ms)
    timer.unref()
    return { dispose: () => clearTimeout(timer) }
  }
}

interface Held<T> {
  item: T
  expiresAt: number
  timer: Disposable
}

/** `held`: die Ablage; ein Test sieht darin nach, was noch liegt. */
export function createTakeBacks<T>(clock: TakeBackClock, lastsMs: number, held = new Map<string, Held<T>>()) {
  let ended = false
  return {
    /** Legt `item` ab; die Frist zählt ab jetzt. */
    put(item: T): { token: string; expiresAt: number } {
      const token = randomUUID()
      const expiresAt = clock.now() + lastsMs
      if (!ended) {
        const timer = clock.after(lastsMs, () => void held.delete(token))
        held.set(token, { item, expiresAt, timer })
      }
      return { token, expiresAt }
    },
    /**
     * Entnimmt, was unter `token` liegt, ohne `await`: Von zwei gleichzeitigen Aufrufen bekommt es einer. `valid`: Läuft
     * die Frist noch?
     */
    take(token: string): { item: T; valid(): boolean } | undefined {
      const found = held.get(token)
      if (!found) return undefined
      held.delete(token)
      found.timer.dispose()
      const valid = () => clock.now() < found.expiresAt
      return valid() ? { item: found.item, valid } : undefined
    },
    /** Was unter `token` liegt, ohne es zu entnehmen. */
    peek: (token: string): T | undefined => held.get(token)?.item,
    dispose(): void {
      ended = true
      for (const { timer } of held.values()) timer.dispose()
      held.clear()
    }
  }
}
