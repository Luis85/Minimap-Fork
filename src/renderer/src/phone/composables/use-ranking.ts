/**
 * Epics und Features vom Handy ordnen (remote-control/327): Die neue Rangfolge steht sofort da, der Rechner bekommt die
 * Schritte der Reihe nach, jeden über den Stand nach dem vorigen. Lehnt er einen ab, steht wieder da, was er kennt.
 */
import { shallowRef } from 'vue'
import type { RemotePullList } from '../../../../shared/remote/pulls'
import { rankBacklog, type NotRanked } from '../api/pulls'
import type { Send } from '../api/sessions'
import { ranksAfter, type RankMove, type Ranks } from '../pulls/feature-order'

export function useRanking(
  send: Send,
  /** Die Liste, wie der Rechner sie zuletzt schickte. */
  read: () => RemotePullList | undefined,
  /** Wartet auf eine Liste, die schon unterwegs ist: Sie kennt den Schritt vielleicht noch nicht. */
  settle: () => Promise<void> | undefined,
  /** Alles ist beantwortet: Was gespeichert ist, bleibt stehen, bis die nächste Liste kommt. */
  keep: (ranked: ((list: RemotePullList) => RemotePullList) | undefined) => void
) {
  /** Die Rangfolge, solange der Rechner sie noch nicht bestätigt hat. */
  const ahead = shallowRef<Ranks>()
  /** Die vor dem letzten Schritt. */
  let before: Ranks | undefined
  /** Der Stand der Konfiguration nach dem letzten eigenen Schritt, bis eine Liste ihn nennt. */
  let revision: string | undefined
  let last: Promise<unknown> = Promise.resolve()
  let steps = 0

  /** Nur die Folge gilt voraus; was über jedes bekannt ist, kommt aus der Liste. */
  function inOrder<T extends { project: string; id: string }>(items: readonly T[], order: readonly T[] = []): T[] {
    const key = ({ project, id }: T): string => JSON.stringify([project, id])
    const ranks = new Map(order.map((item, at) => [key(item), at]))
    return items.toSorted((a, b) => (ranks.get(key(a)) ?? Infinity) - (ranks.get(key(b)) ?? Infinity) || 0)
  }
  function withRanks(list: RemotePullList, ranks = ahead.value): RemotePullList {
    if (!ranks || !list.epics || !list.features) return list
    return { ...list, epics: inOrder(list.epics, ranks.epics), features: inOrder(list.features, ranks.features) }
  }

  async function rank({ project, ...move }: RankMove): Promise<NotRanked | undefined> {
    const list = read()
    const at = list?.projects.find(({ name }) => name === project)?.ranking
    if (!list || !at) return 'gone'
    const { epics, features } = withRanks(list)
    const now: Ranks = { ...(epics && { epics }), ...(features && { features }) }
    ahead.value = move.spot.how === 'back' ? (before ?? now) : ranksAfter(now, { project, ...move })
    before = now
    const step = ++steps
    const sent = last.then(async () => {
      const done = await rankBacklog(send, { ...move, project: at.project, revision: revision ?? at.revision })
      if ('reason' in done) return done.reason
      revision = done.revision
      return undefined
    })
    last = sent
    const refused = await sent
    await settle()
    // Kam inzwischen ein weiterer Schritt, räumt er auf.
    if (step !== steps) return refused
    const ranks = ahead.value
    const reached = revision
    ahead.value = undefined
    revision = undefined
    const projects = (rows: RemotePullList['projects']) =>
      rows.map((row) =>
        row.name === project && reached !== undefined ? { ...row, ranking: { ...at, revision: reached } } : row
      )
    keep(refused ? undefined : (known) => ({ ...withRanks(known, ranks), projects: projects(known.projects) }))
    return refused
  }
  function forget(): void {
    steps += 1
    ahead.value = undefined
    before = undefined
    revision = undefined
  }
  return { withRanks, rank, forget }
}
