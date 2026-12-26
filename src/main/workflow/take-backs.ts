/**
 * Die offenen Rücknahmen einer Umgebung (workflow-board/75): je Token, was zurückzunehmen wäre, für einen Aufrufer und
 * eine Frist. Was abläuft, geht von selbst; nach `dispose` ist nichts mehr da und nichts kommt dazu.
 */
import { randomUUID } from 'node:crypto'
import { holderKey, holderOf, isOwner } from '../../shared/agent-api/caller'
import type { Disposable } from '../ports/disposable'
import type { ServiceViewer } from '../ports/environment-services'

/** Die Zeit; ein Test reicht seine eigene ein. */
export interface TakeBackClock {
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

/** Wem ein Token gehört: Alle Fenster sind der eine Nutzer. `undefined`: Der Aufrufer nennt keine Kennung. */
export function takeBackHolder(viewer: ServiceViewer): string | undefined {
  if (isOwner(viewer)) return viewer.kind
  if ('agentId' in viewer || 'client' in viewer) return holderKey(holderOf(viewer))
  return 'id' in viewer ? `${viewer.kind}:${viewer.id}` : undefined
}

interface Held<T> {
  item: T
  holder: string | undefined
  expiresAt: number
  timer: Disposable
}

/** `held`: die Ablage; ein Test sieht darin nach, was noch liegt. */
export function createTakeBacks<T>(clock: TakeBackClock, lastsMs: number, held = new Map<string, Held<T>>()) {
  let ended = false
  return {
    /** Legt `item` ab; die Frist zählt ab jetzt. */
    put(item: T, holder: string | undefined): { token: string; expiresAt: number } {
      const token = randomUUID()
      const expiresAt = clock.now() + lastsMs
      if (!ended) {
        const timer = clock.after(lastsMs, () => void held.delete(token))
        held.set(token, { item, holder, expiresAt, timer })
      }
      return { token, expiresAt }
    },
    /**
     * Entnimmt, was unter `token` liegt, ohne `await`: Von zwei gleichzeitigen Aufrufen bekommt es einer. Ein fremdes
     * Token bleibt für seinen Aufrufer liegen. `valid`: Läuft die Frist noch?
     */
    take(token: string, holder: string | undefined): { item: T; valid(): boolean } | undefined {
      const found = held.get(token)
      if (!found || holder === undefined || found.holder !== holder) return undefined
      held.delete(token)
      found.timer.dispose()
      const valid = () => clock.now() < found.expiresAt
      return valid() ? { item: found.item, valid } : undefined
    },
    dispose(): void {
      ended = true
      for (const { timer } of held.values()) timer.dispose()
      held.clear()
    }
  }
}
