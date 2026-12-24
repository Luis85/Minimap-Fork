/**
 * Der Stapel dieser Umgebung (workflows/86): was bei ihren Autopiloten wartet, in der Reihenfolge, in der es dran ist. Es
 * zählen die Labels des letzten Lesens, nicht die beim Ereignis: „Fastlane“ wirkt auch auf das, was schon wartet.
 */
import type { AbsolutePath } from '../../../shared/brands'
import { byRank, stackRank, type StackRank } from '../../../shared/workflows/autopilots/stack'
import type { Deferred } from './deferred'
import type { FactSources } from './facts-wait'
import type { LaneSource } from './lane'
import type { Activation } from './storage'

interface Parts extends Pick<FactSources, 'facts'>, LaneSource {
  environment: AbsolutePath
}

export function createStack({ facts, environment, lane }: Parts) {
  function labelsOf({ pull }: Deferred): readonly string[] {
    const reading = pull && facts?.()?.latest(environment)
    if (!reading || 'reason' in reading) return []
    return reading.pulls.find(({ number }) => String(number) === pull.number)?.labels ?? []
  }
  /** Ohne Zeitpunkt wartet es seit einer Fassung, die ihn noch nicht schrieb, also am längsten. */
  const rankOf = (item: Deferred): StackRank => stackRank(labelsOf(item), item.at ?? 0)

  return {
    rankOf,
    /** Alles Wartende dieser Aktivierungen, das Nächste zuerst. */
    ordered: (rows: readonly Activation[]) =>
      rows
        .flatMap((row) => {
          // Ein Ticket trägt kein Label: Dort sagt es sein Feature.
          const leads = lane?.leads(row) ? { fastlane: true } : {}
          return (row.deferred ?? []).map((item) => ({ id: row.id, item, rank: { ...rankOf(item), ...leads } }))
        })
        .sort((a, b) => byRank(a.rank, b.rank))
  }
}
