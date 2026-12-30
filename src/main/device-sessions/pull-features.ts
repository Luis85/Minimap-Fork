/**
 * Die Features im Backlog des Handys (remote-control/325): was das Board über sie weiß, dazu die Chats daran. Welche Arbeit
 * zu welchem gehört, steht an der Arbeit; die Liste ordnet das Handy.
 */
import type { Session } from '../../shared/session'
import type { RemoteFeature, RemotePull, RemotePullList } from '../../shared/remote/pulls'
import type { BacklogFeature, BacklogFeatures } from '../ports/backlog-features'
import type { OpenEnvironment } from '../ports/window-registry'
import type { pullSessionAccess } from './pull-sessions'
import type { NativeItem } from './sources'
import type { remoteSessions, RemoteTarget } from './visible-sessions'

/** `revision`: der Stand der Konfiguration, zu dem die Rangfolge gehört. */
export type ListedFeatures = Required<Pick<RemotePullList, 'epics' | 'features'>> & { revision: string }

interface FeatureParts {
  board: BacklogFeatures | undefined
  remote: Pick<ReturnType<typeof remoteSessions>, 'collect'>
  /** Chats, die arbeiten oder warten und zu keinem offenen Pull Request gehören. */
  looseIn: ReturnType<typeof pullSessionAccess>['looseIn']
  chatAt: (target: RemoteTarget) => NativeItem | undefined
  /** Die Kennung fürs Handy, wenn es die Session kennt. */
  knownId: (session: Session) => string | undefined
  now: () => number
}

/** So viele Chats nennt ein Feature. */
const MOST_CHATS = 5
/** So viel von seiner Beschreibung. */
const MOST_TEXT = 600

/** Womit ein Chat begann: der Bereich seiner Idee und die Features an seiner ersten Nachricht. */
function begunWith(item: NativeItem | undefined): readonly string[] {
  if (!item) return []
  const { idea, conversation } = item.entry
  const named = (conversation.history[0]?.references ?? []).flatMap((ref) =>
    ref.kind === 'minimap-item' && ref.item === 'feature' ? [ref.id] : []
  )
  return [...(idea ? [idea.area] : []), ...named]
}
/** Zuerst, was wartet, dann, was arbeitet. */
const urgency = ({ session: { status } }: RemoteTarget): number =>
  status === 'needs-you' ? 0 : status === 'running' ? 1 : 2

export function pullFeatures({ board, remote, looseIn, chatAt, knownId, now }: FeatureParts) {
  const belongs =
    ({ id, sessions }: BacklogFeature) =>
    (target: RemoteTarget): boolean =>
      [target.session.id, ...(target.session.replaces ?? [])].some((one) => sessions.has(one)) ||
      begunWith(chatAt(target)).includes(id)
  const quiet = ({ session: { lastActivity } }: RemoteTarget): number => Math.max(0, now() - lastActivity)

  return async (
    { path, name: project }: OpenEnvironment,
    rows: readonly RemotePull[]
  ): Promise<ListedFeatures | undefined> => {
    if (!board) return undefined
    const [{ epics, features, revision }, loose, all] = await Promise.all([
      board.read(path),
      looseIn(path),
      remote.collect(path)
    ])
    const named = new Set(rows.flatMap((row) => row.features ?? []))
    const everyone = [...all.values()]
    const found = features.flatMap((feature): RemoteFeature[] => {
      const { id, title, text, epic, tickets, sunset } = feature
      const chats = loose.filter(belongs(feature))
      if (sunset && !named.has(id) && !chats.length) return []
      const waiting = chats.filter(({ session }) => session.status === 'needs-you').map(quiet)
      const own = everyone
        .filter(belongs(feature))
        .toSorted((a, b) => urgency(a) - urgency(b) || b.session.lastActivity - a.session.lastActivity)
      const ages = own.map(quiet)
      const known = own.flatMap(({ session }) => knownId(session) ?? []).slice(0, MOST_CHATS)
      return [
        {
          ...{ id, project, title, tickets },
          ...(text && { text: text.length > MOST_TEXT ? `${text.slice(0, MOST_TEXT).trimEnd()} …` : text }),
          ...(known.length && { chats: known }),
          ...(epic !== undefined && { epic }),
          ...(chats.length && { chat: waiting.length ? 'waiting' : 'running' }),
          ...(waiting.length && { waitingMs: Math.max(...waiting) }),
          ...(ages.length && { quietMs: Math.min(...ages) })
        }
      ]
    })
    return { epics: epics.map((one) => ({ ...one, project })), features: found, revision }
  }
}
