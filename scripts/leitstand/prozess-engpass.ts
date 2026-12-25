/**
 * Der eine Engpass nach fester Regel: die Stelle, an der zusammen die meisten Stunden gewartet werden, wenn dort seit der
 * Ankunft des am längsten Wartenden mehr kam als ging. Im Bau wird gearbeitet, nicht gewartet: Dort zählt nur, was über
 * die Schwelle „stockt“ hinausgeht. Keiner ist eine gültige Antwort.
 */
import type { Process } from './prozess.ts'
import { RULES } from './prozess-schwellen.ts'
import type { Spot, Waiting } from './prozess-spuren.ts'
import { HOUR } from './zahlen.ts'

/**
 * Bei Gleichstand in dieser Reihenfolge: zuerst der Nutzer, weil ihn niemand vertreten kann, dann vom Ende des Flusses
 * nach vorn, weil dort die meiste Arbeit schon steckt.
 */
const BOTTLENECKS = ['user', 'transfer', 'release', 'review', 'fix', 'build'] as const
export type BottleneckId = (typeof BOTTLENECKS)[number]

export type Bottleneck =
  | {
      kind: 'found'
      at: BottleneckId
      count: number
      oldest: Waiting
      /** Alles Warten dort zusammen, in Millisekunden. */
      total: number
    }
  | { kind: 'none' }
  /** Zu kurz oder an zu wenigen Zeitpunkten beobachtet. */
  | { kind: 'few-data' }

/** Alles Warten ab dem Zeitpunkt, von dem an es bei jedem zählt. */
const totalOf = ({ waiting }: Spot, now: number, free: number): number =>
  waiting.reduce((sum, { since }) => sum + Math.max(0, now - since - free), 0)

export function bottleneckOf({
  now,
  start,
  moments,
  waits,
  limits
}: Pick<Process, 'now' | 'start' | 'moments' | 'waits' | 'limits'>): Bottleneck {
  const shortest = RULES.bottleneckHours * HOUR
  if (start === undefined || moments < RULES.fewestMoments || now - start < shortest) return { kind: 'few-data' }
  const found = BOTTLENECKS.flatMap((at) => {
    const spot = waits[at]
    const [oldest] = spot.waiting
    const free = at === 'build' ? limits.build.slow * HOUR : 0
    if (!oldest || !spot.grows || now - oldest.since < Math.max(shortest, free)) return []
    return [{ kind: 'found' as const, at, count: spot.waiting.length, oldest, total: totalOf(spot, now, free) }]
  })
  // `toSorted` ist stabil: Bei gleicher Summe und gleichem Alter entscheidet die Reihenfolge oben.
  return found.toSorted((a, b) => b.total - a.total || a.oldest.since - b.oldest.since)[0] ?? { kind: 'none' }
}
