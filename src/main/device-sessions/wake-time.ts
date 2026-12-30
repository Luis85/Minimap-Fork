/** Wecken nach Zeit (remote-control/139): die tägliche Uhrzeit eines Menschen und die Wiedervorlage des Agenten. */
import type { PromptTextOf } from '../../shared/prompts/text-of'
import type { ChatWake, DailyWake } from '../ports/chat-wakes'
import type { Disposable } from '../ports/disposable'
import { quoted } from './wake-line'

/** Im Ruhezustand des Rechners stehen Zeitgeber still; so spät fällt nach dem Aufwachen höchstens auf, dass es Zeit ist. */
const TICK_MS = 60_000

/**
 * Wann die Uhrzeit nach `since` das nächste Mal da ist, nach der Uhr des Rechners. Gibt es sie am Tag der Umstellung nicht,
 * kommt sie eine Stunde später; gibt es sie zweimal, zählt die erste.
 */
export function nextDaily({ time, since }: Pick<DailyWake, 'time' | 'since'>): number {
  const [hours = 0, minutes = 0] = time.split(':').map(Number)
  const from = new Date(since)
  const on = (days: number): number =>
    new Date(from.getFullYear(), from.getMonth(), from.getDate() + days, hours, minutes).getTime()
  return on(0) > since ? on(0) : on(1)
}

/** Eine fällige Wiedervorlage wird zur Neuigkeit, die mit der nächsten Weckung geht; sonst bleibt alles, wie es ist. */
export function ripened(wake: ChatWake, now: number, text: PromptTextOf): ChatWake {
  const { events } = wake
  if (!events?.again || events.again.at > now) return wake
  const { id, reason } = events.again
  const line = `${text('wake.again')}: ${quoted(reason)}`
  const by = { by: 'again', reason } as const
  return {
    ...wake,
    events: { ...events, again: undefined, news: [...events.news, { id, subscription: id, line, by }] }
  }
}

/** Ein Wecker, der eine Zeit an der Uhr abliest; ein neuer Termin ersetzt den vorigen. */
export function alarm(now: () => number, ring: () => void): { at(time: number): void } & Disposable {
  let timer: ReturnType<typeof setTimeout> | undefined
  function at(time: number): void {
    clearTimeout(timer)
    if (time === Infinity) return
    const left = Math.max(0, time - now())
    timer = setTimeout(() => (time > now() ? at(time) : ring()), Math.min(left, TICK_MS))
  }
  return { at, dispose: () => clearTimeout(timer) }
}
