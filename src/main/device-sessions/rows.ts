/** Die Zeilen der Übersicht: jede Session mit ihrer Kennung fürs Handy, ihrem Platz und dem, woraus sie entstand. */
import type { AbsolutePath, SessionId } from '../../shared/brands'
import type { RemoteRow } from '../../shared/remote'
import { inOrder, rowOf } from '../../shared/remote/rows'
import type { OpenEnvironment } from '../ports/window-registry'
import type { NativeEntry } from '../ports/native-history'
import type { NativeSessions } from '../sessions'
import type { RemoteSeen } from '../../shared/remote/seen'
import type { ChatReads } from './chat-reads'
import type { remoteFavorites } from './favorites'
import type { groupAccess } from './groups'
import type { agentSessions } from './agent-sessions'
import type { MessageQueue } from './message-queue'
import type { remoteOrder } from './order'
import type { projectIds, sessionIds } from './phone-ids'
import type { pullLinks } from './pull-links'
import type { questionsForDevice } from './questions'
import type { NativeItem } from './sources'
import type { remoteSessions, RemoteTarget } from './visible-sessions'

interface RowParts {
  sessions: Pick<NativeSessions, 'overview' | 'relations'>
  remote: Pick<ReturnType<typeof remoteSessions>, 'collect' | 'chatOf' | 'allowedLocation' | 'openProjects'>
  ids: Pick<ReturnType<typeof sessionIds>, 'idOf' | 'knownId' | 'keepOnly'>
  projects: Pick<ReturnType<typeof projectIds>, 'idOf'>
  favorites: Pick<ReturnType<typeof remoteFavorites>, 'has'>
  reads: Pick<ChatReads, 'isUnread' | 'mark'>
  targetOf: (id: string) => RemoteTarget | undefined
  groups: Pick<ReturnType<typeof groupAccess>, 'of'>
  owners: Pick<ReturnType<typeof agentSessions>, 'of'>
  order: Pick<ReturnType<typeof remoteOrder>, 'placesOf'>
  waiting: Pick<MessageQueue, 'countOf' | 'statusOf'>
  pullsOf: ReturnType<typeof pullLinks>
  /** Die Chats, deren Agent auf die Antwort auf eine eigene Frage wartet, mit deren Titel (431). */
  questionsIn: ReturnType<typeof questionsForDevice>['waitingIn']
  chatAt: (target: RemoteTarget) => NativeItem | undefined
  writable: (target: RemoteTarget) => boolean
  current: () => boolean
  now: () => number
}

/** Der Chat hinter einer Zeile, auch wenn sein Projekt zu ist; eine Session im Terminal hat keinen. */
function sessionEntry(
  sessions: Pick<NativeSessions, 'relations'>,
  { environment, session }: Pick<RemoteTarget, 'environment' | 'session'>
): NativeEntry | undefined {
  if (session.kind !== 'native') return undefined
  const all = sessions.relations(environment.path)
  return 'reason' in all
    ? undefined
    : all.value.find(({ conversation }) => conversation.snapshot.sessionId === session.id)
}

export function sessionRows(parts: RowParts) {
  const { sessions, remote, projects, favorites, groups, order, waiting, current } = parts
  const { idOf, knownId, keepOnly } = parts.ids
  /**
   * Die Zeile der Session. An einem nativen Chat steht, woraus er entstand, auch wenn sein Projekt zu ist: Sonst stünden
   * dessen Chats flach da und sprängen beim Öffnen um (216). Die Kennung des Projekts hat nur ein offenes.
   */
  function ownRow(target: RemoteTarget): RemoteRow {
    const favorite = favorites.has(target.session) && { favorite: true as const }
    const group = groups.of(target.session)
    const agent = parts.owners.of(target.session)
    const row = {
      ...rowOf(idOf(target), target, parts.now()),
      ...favorite,
      ...(group !== undefined && { group }),
      ...(agent !== undefined && { agent })
    }
    const projectId = target.open ? projects.idOf(target.environment.path) : undefined
    if (target.session.kind !== 'native') return { ...row, ...(projectId !== undefined && { home: projectId }) }
    const item = target.open ? parts.chatAt(target) : undefined
    const waits = item && { ...waiting.countOf(item), status: waiting.statusOf(item, row.status) }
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
    /** Bis hierhin war der Chat an einem Gerät zu sehen; `undefined`: Es gibt ihn dort nicht. */
    seen({ session, sequence }: RemoteSeen): boolean | undefined {
      const target = parts.targetOf(session)
      const chat = target && current() ? sessionEntry(sessions, target) : undefined
      return chat && parts.reads.mark(chat, sequence)
    },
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
      // Zuerst: Ein beendeter Chat steht nur da, wenn sein Agent noch auf eine Antwort wartet (`stays`).
      const questions = await parts.questionsIn(new Set(remote.openProjects().map(({ path }) => path)))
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
        const entry = sessionEntry(sessions, target)
        const nth = target.origins && places.get(target.environment.path)?.get(target.session.id)
        const asked = target.open ? questions.get(target.session.id) : undefined
        const row = ownRow(target)
        return {
          ...row,
          // Eine Rückfrage im Verlauf hält den Agenten an; sie steht vor der Frage in einer eigenen Ansicht.
          ...(asked !== undefined && {
            status: 'needs-you' as const,
            asks: row.asks ?? { kind: 'question' as const, subject: asked }
          }),
          ...(nth !== undefined && { nth }),
          ...(rank !== undefined && { rank }),
          ...(entry && parts.reads.isUnread(entry) && { unread: true as const }),
          ...(pull && { pull })
        }
      })
    }
  }
}
