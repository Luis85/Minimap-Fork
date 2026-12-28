/**
 * Die Features im Backlog des Handys (remote-control/325): was das Board über sie weiß, dazu die Chats daran. Welche Arbeit
 * zu welchem gehört, steht an der Arbeit; die Liste ordnet das Handy.
 */
import type { NativeIdea } from '../../shared/sessions/native-idea'
import type { RemoteFeature, RemotePull, RemotePullList } from '../../shared/remote/pulls'
import type { BacklogFeature, BacklogFeatures } from '../ports/backlog-features'
import type { OpenEnvironment } from '../ports/window-registry'
import type { pullSessionAccess } from './pull-sessions'
import type { remoteSessions, RemoteTarget } from './visible-sessions'

interface FeatureParts {
  board: BacklogFeatures | undefined
  remote: Pick<ReturnType<typeof remoteSessions>, 'collect'>
  /** Chats, die arbeiten oder warten und zu keinem offenen Pull Request gehören. */
  looseIn: ReturnType<typeof pullSessionAccess>['looseIn']
  /** Die Idee, aus der ein Chat entstand: Ihr Bereich ist ein Feature. */
  ideaOf: (target: RemoteTarget) => NativeIdea | undefined
  now: () => number
}

export function pullFeatures({ board, remote, looseIn, ideaOf, now }: FeatureParts) {
  const belongs =
    ({ id, sessions }: BacklogFeature) =>
    (target: RemoteTarget): boolean =>
      [target.session.id, ...(target.session.replaces ?? [])].some((one) => sessions.has(one)) ||
      ideaOf(target)?.area === id
  const quiet = ({ session: { lastActivity } }: RemoteTarget): number => Math.max(0, now() - lastActivity)

  return async (
    { path, name: project }: OpenEnvironment,
    rows: readonly RemotePull[]
  ): Promise<Required<Pick<RemotePullList, 'epics' | 'features'>> | undefined> => {
    if (!board) return undefined
    const [{ epics, features }, loose, all] = await Promise.all([board.read(path), looseIn(path), remote.collect(path)])
    const named = new Set(rows.flatMap((row) => row.features ?? []))
    const everyone = [...all.values()]
    const found = features.flatMap((feature): RemoteFeature[] => {
      const { id, title, epic, open, sunset } = feature
      const chats = loose.filter(belongs(feature))
      if (sunset && !named.has(id) && !chats.length) return []
      const waiting = chats.filter(({ session }) => session.status === 'needs-you').map(quiet)
      const ages = everyone.filter(belongs(feature)).map(quiet)
      return [
        {
          ...{ id, project, title, open },
          ...(epic !== undefined && { epic }),
          ...(chats.length && { chat: waiting.length ? 'waiting' : 'running' }),
          ...(waiting.length && { waitingMs: Math.max(...waiting) }),
          ...(ages.length && { quietMs: Math.min(...ages) })
        }
      ]
    })
    return { epics: epics.map((one) => ({ ...one, project })), features: found }
  }
}
