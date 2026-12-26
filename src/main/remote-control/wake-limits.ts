/** Die Grenzen der Weckungen (remote-control/124, 138): Sie zählen, bis ein Mensch schreibt. */
import type { ChatWake, EventWakes } from '../ports/chat-wakes'
import type { NativeItem } from './sources'

/** So viele Weckungen durch eine Datei ohne Nachricht eines Menschen, dann hält das Wecken an. */
export const MOST = 5
/** So viele Weckungen durch eigene Abos in 24 Stunden ohne Nachricht eines Menschen. */
export const MOST_A_DAY = 30
const DAY_MS = 24 * 60 * 60_000
/** So weit liegen zwei Weckungen durch eigene Abos mindestens auseinander. */
export const APART_MS = 2 * 60_000

/** Die Aufträge am Ende des Verlaufs, die alle Weckungen waren. */
function wokenInRow({ entry }: NativeItem, { file, events }: ChatWake): Set<string> {
  const woken = new Set([...(file?.ids ?? []), ...(events?.woken ?? []).map(({ id }) => id)])
  const { history } = entry.conversation
  const human = history.findLastIndex(({ commandId }) => !woken.has(commandId))
  return new Set(history.slice(human + 1).map(({ commandId }) => commandId))
}

/** Der letzte Lauf endete nicht mit einer Antwort: Dann ist erst der Mensch wieder dran. */
function brokenOff({ snapshot: { phase, lastRun } }: NativeItem): 'run' | undefined {
  return phase !== 'active' && lastRun && lastRun.result.kind !== 'completed' ? 'run' : undefined
}

export function fileHalt(item: NativeItem, wake: ChatWake): 'limit' | 'run' | undefined {
  const row = wokenInRow(item, wake)
  return (wake.file?.ids ?? []).filter((id) => row.has(id)).length >= MOST ? 'limit' : brokenOff(item)
}

export function eventsHalt(item: NativeItem, wake: ChatWake, now: number): 'day' | 'run' | undefined {
  const row = wokenInRow(item, wake)
  const today = (wake.events?.woken ?? []).filter(({ id, at }) => row.has(id) && at > now - DAY_MS)
  return today.length >= MOST_A_DAY ? 'day' : brokenOff(item)
}

/** Ab wann die nächste Weckung durch Abos gehen darf. */
export const nextAt = ({ woken }: EventWakes): number => (woken.at(-1)?.at ?? -Infinity) + APART_MS
/** Wann die Tagesgrenze die älteste Weckung vergisst. */
export const dayOver = ({ woken }: EventWakes): number => (woken.at(-MOST_A_DAY)?.at ?? -Infinity) + DAY_MS
