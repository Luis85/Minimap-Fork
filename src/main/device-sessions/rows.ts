/** Die Zeilen der Übersicht: jede Session mit ihrer Kennung fürs Handy, ihrem Platz und dem, woraus sie entstand. */
import type { AbsolutePath, SessionId } from '../../shared/brands'
import type { RemoteRow } from '../../shared/remote'
import { inOrder, rowOf } from '../../shared/remote/rows'
import type { OpenEnvironment } from '../ports/window-registry'
import type { NativeSessions } from '../sessions'
import type { remoteFavorites } from './favorites'
import type { groupAccess } from './groups'
import type { LapsedMessages } from './lapsed-messages'
import type { remoteOrder } from './order'
import type { projectIds, sessionIds } from './phone-ids'
import type { pullLinks } from './pull-links'
import type { NativeItem } from './sources'
import type { remoteSessions, RemoteTarget } from './visible-sessions'
import type { waitingMessages } from './waiting-messages'

interface RowParts {
  sessions: Pick<NativeSessions, 'overview' | 'relations'>
  remote: Pick<ReturnType<typeof remoteSessions>, 'collect' | 'chatOf' | 'allowedLocation'>
  ids: Pick<ReturnType<typeof sessionIds>, 'idOf' | 'knownId' | 'keepOnly'>
  projects: Pick<ReturnType<typeof projectIds>, 'idOf'>
  favorites: Pick<ReturnType<typeof remoteFavorites>, 'has'>
  groups: Pick<ReturnType<typeof groupAccess>, 'of'>
  order: Pick<ReturnType<typeof remoteOrder>, 'placesOf'>
  waiting: Pick<ReturnType<typeof waitingMessages>, 'countOf' | 'statusOf'>
  lapsed: Pick<LapsedMessages, 'countOf' | 'statusOf'>
  pullsOf: ReturnType<typeof pullLinks>
  chatAt: (target: RemoteTarget) => NativeItem | undefined
  writable: (target: RemoteTarget) => boolean
  current: () => boolean
  now: () => number
}

export function sessionRows(parts: RowParts) {
  const { sessions, remote, projects, favorites, groups, order, waiting, lapsed, current } = parts
  const { idOf, knownId, keepOnly } = parts.ids
  /**
   * Die Zeile der Session. An einem nativen Chat steht, woraus er entstand, auch wenn sein Projekt zu ist: Sonst stünden
   * dessen Chats flach da und sprängen beim Öffnen um (216). Die Kennung des Projekts hat nur ein offenes.
   */
  function ownRow(target: RemoteTarget): RemoteRow {
    const favorite = favorites.has(target.session) && { favorite: true as const }
    const group = groups.of(target.session)
    const row = { ...rowOf(idOf(target), target, parts.now()), ...favorite, ...(group !== undefined && { group }) }
    if (target.session.kind !== 'native') return row
    const projectId = target.open ? projects.idOf(target.environment.path) : undefined
    const item = target.open ? parts.chatAt(target) : undefined
    const waits = item && {
      ...waiting.countOf(item),
      ...lapsed.countOf(item),
      status: lapsed.statusOf(item, waiting.statusOf(item, row.status))
    }
    const origins = (target.origins ?? []).flatMap(({ sessionId, turn }) => {
      const session = knownId({ ...target.session, id: sessionId })
      return session === undefined ? [] : [{ session, ...(turn !== undefined && { turn }) }]
    })
    return { ...row, ...waits, ...(projectId !== undefined && { projectId }), ...(origins.length && { origins }) }
  }
  /** Die Chats des Projekts, der wievielte jeder ist: Der Speicher behält die Folge, in der sie entstanden. */
  function bornIn(root: AbsolutePath): Map<string, number> {
    const all = sessions.relations(root)
    return new Map('reason' in all ? [] : all.value.map((entry, at) => [entry.conversation.snapshot.sessionId, at]))
  }
  return {
    /** Die Zeile einer eben begonnenen Session, damit das Handy sie öffnet, ohne auf die Liste zu warten. */
    async begun(environment: OpenEnvironment, sessionId: SessionId): Promise<RemoteRow | undefined> {
      const session = sessions.overview.list(environment.path).sessions.find(({ id }) => id === sessionId)
      const target = session && remote.chatOf(environment, true, session)
      // Auch ein wiederholter Start kann auf einen inzwischen gesperrten Worktree zeigen.
      if (
        !target ||
        target.session.archived ||
        target.session.worktreeRemoved ||
        !(await remote.allowedLocation(target)) ||
        !parts.writable(target)
      )
        return
      return ownRow(target)
    },
    async list(): Promise<RemoteRow[]> {
      const forgetMissing = keepOnly()
      const found = await remote.collect()
      if (!current()) return []
      forgetMissing(found)
      const targets = inOrder([...found.values()])
      const linked = await parts.pullsOf(targets)
      if (!current()) return []
      // Erst jede kennen: Eine Zeile nennt andere.
      targets.forEach(idOf)
      const roots = new Set(targets.filter(({ origins }) => origins).map(({ environment }) => environment.path))
      const places = new Map([...roots].map((path) => [path, bornIn(path)]))
      const rankOf = order.placesOf(targets.map(({ session }) => session))
      return targets.map((target) => {
        const pull = linked.get(target)
        const rank = rankOf(target.session)
        const nth = target.origins && places.get(target.environment.path)?.get(target.session.id)
        return {
          ...ownRow(target),
          ...(nth !== undefined && { nth }),
          ...(rank !== undefined && { rank }),
          ...(pull && { pull })
        }
      })
    }
  }
}
