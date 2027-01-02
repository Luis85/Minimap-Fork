/** Die Rangfolge von Epics und Features auf dem Handy vorausgerechnet (remote-control/327). Was der Rechner antwortet, gilt. */
import type { RemoteEpic, RemoteFeature, RemotePullList } from '../../../../shared/remote/pulls'
import type { RemoteRanking } from '../../../../shared/remote/ranking'

/** Ein Epic oder Feature an eine andere Stelle; `project`: sein Name, wie in der Liste. */
export type RankMove = Pick<RemoteRanking, 'kind' | 'id' | 'spot'> & { project: string }
export type Ranks = Pick<RemotePullList, 'epics' | 'features'>

/** Unter wem etwas steht, das sich ordnen lässt: Nur neben Gleichem mit demselben Wert findet es Platz. Ohne lässt es sich nicht ordnen. */
export const epicSlot = ({ project, fixed }: RemoteEpic): string | undefined =>
  fixed ? undefined : JSON.stringify([project])
export function featureSlot({ project, epic }: RemoteFeature, epics: readonly RemoteEpic[]): string | undefined {
  const above = epics.find((one) => one.project === project && one.id === epic)
  return above && !above.fixed ? JSON.stringify([project, above.id]) : undefined
}

/** `items` nach dem Schritt; `beside`: wer mit dem Bewegten eine Liste teilt. */
function after<T extends { project: string; id: string }>(
  items: readonly T[],
  { project, id, spot }: RankMove,
  beside: (own: T, other: T) => boolean
): T[] {
  const own = items.find((one) => one.project === project && one.id === id)
  const rest = items.filter((one) => one !== own)
  if (!own || spot.how === 'back') return [...items]
  const at = rest.findIndex((one) => beside(own, one) && (spot.how === 'top' || one.id === spot.at))
  return at < 0 ? [...items] : rest.toSpliced(spot.how === 'after' ? at + 1 : at, 0, own)
}

/** Die Rangfolge nach dem Schritt; geht er nicht, bleibt sie. */
export function ranksAfter({ epics = [], features = [] }: Ranks, move: RankMove): Ranks {
  if (move.kind === 'epic') return { epics: after(epics, move, (a, b) => a.project === b.project), features }
  return { epics, features: after(features, move, (a, b) => a.project === b.project && a.epic === b.epic) }
}

/** Es lässt sich ordnen und steht noch nicht ganz oben. */
export function canRise({ epics = [], features = [] }: Ranks, own: RemoteFeature | RemoteEpic): boolean {
  const first = <T extends { id: string }>(items: readonly T[], slotOf: (item: T) => string | undefined, one: T) => {
    const slot = slotOf(one)
    return slot === undefined || items.find((other) => slotOf(other) === slot)?.id === one.id
  }
  return !('tickets' in own ? first(features, (one) => featureSlot(one, epics), own) : first(epics, epicSlot, own))
}
