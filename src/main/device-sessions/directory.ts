/**
 * Alles, was die Freigabe dem Handy anbietet: Liste und Verlauf der Sessions, Eingaben, Starts und Pull Requests. Hier
 * laufen die Teile zusammen; jede Eingabe prüft neu, ob das Projekt der Session noch ein Fenster hat.
 */
import { resolve } from 'node:path'
import type { SessionId } from '../../shared/brands'
import type { RemoteRow, RemoteView } from '../../shared/remote'
import { continuable, inOrder, rowOf } from '../../shared/remote/rows'
import { remoteProfileId, type RemoteChat } from '../ports/remote-control'
import type { OpenEnvironment } from '../ports/window-registry'
import type { NativeSessions } from '../sessions'
import type { ContextGate } from '../work-contexts'
import { remoteContinuation } from './continuation'
import { nativeAccess } from './native-chat'
import { openProjectIds, sessionIds } from './phone-ids'
import { pullSessionAccess } from './pull-sessions'
import { remotePulls } from './pulls'
import { createPullBackend } from './pull-backend'
import { grantClient, pullClient } from '../agent-api'
import { terminalService } from './screen'
import { remoteReading } from './reading'
import type { NativeItem, RemoteSources } from './sources'
import { remoteStarts } from './starts'
import { sessionClient } from '../agent-api'
import type { DeviceConnection } from '../ports/device-gate'
import { writeClient, startClient } from '../agent-api'
import { remoteSessions, type RemoteTarget } from './visible-sessions'

export function directory(
  sessions: NativeSessions,
  sources: RemoteSources,
  current: () => boolean,
  steering: WeakSet<NativeItem>,
  gate?: ContextGate,
  stopped?: AbortSignal
): RemoteChat {
  const { now } = sources.clock
  const remote = remoteSessions(sessions, sources)
  const reading = remoteReading(sessions, sources, remote)
  const { idOf, idForPull, targetOf, keepOnly, checked } = sessionIds()
  const projects = openProjectIds(remote, current)
  function kind(id: string) {
    const row = targetOf(id)
    // Gleich nach dem Start der App fragt das Handy nach seinem offenen Chat, bevor jemand die Liste las (154).
    if (!row || row.open !== remote.isOpen(row.environment.path)) return 'refresh'
    if (!writable(row)) return
    if (row.session.kind === 'native') return 'native'
    const owner = sources.terminals.terminalOwner(row.session.id)
    if (
      owner &&
      !owner.isClosed() &&
      !sources.terminals.isChanging(row.session.id) &&
      sources.registry
        .environmentPages()
        .some(({ page, environment }) => page.id === owner.id && environment.path === row.environment.path) &&
      sources.terminals.terminalForInput(row.session.id)
    )
      return 'screen'
    return undefined
  }
  const terminal = terminalService(sources, targetOf)
  function withToken(token: string): RemoteChat {
    const connection = sources.deviceGate?.(token, {
      session: (id) => (current() ? targetOf(id)?.environment.path : undefined),
      sessionId: (id) => targetOf(id)?.session.id,
      project: (id) => projects.projectOf(id)?.path,
      hasWindow: (root) => current() && remote.isOpen(root),
      terminal,
      starts,
      writer: readable,
      pulls: pullBackend,
      isTerminal: (id) => targetOf(id)?.session.kind !== 'native',
      allowed: async (type, id) =>
        type === 'session' ? !!(await checked(id, remote.allowed)) : !!(await projects.checked(id)),
      projects: projects.visible,
      sessions: backend
    })
    return connected(connection)
  }
  /** Die Zeile einer eben begonnenen Session, damit das Handy sie öffnet, ohne auf die Liste zu warten. */
  async function begun(environment: OpenEnvironment, sessionId: SessionId): Promise<RemoteRow | undefined> {
    const session = sessions.overview.list(environment.path).sessions.find(({ id }) => id === sessionId)
    const target = session && { environment, open: true, session }
    // Auch ein wiederholter Start kann auf einen inzwischen gesperrten Worktree zeigen.
    if (
      !target ||
      target.session.archived ||
      target.session.worktreeRemoved ||
      !(await remote.allowedLocation(target)) ||
      !writable(target)
    )
      return
    return rowOf(idOf(target), target, now())
  }
  /** Nur dann darf vom Handy etwas ankommen: Die Freigabe läuft, und das Projekt der Session hat ein Fenster. */
  function writable({ open, environment }: RemoteTarget) {
    return open && current() && remote.isOpen(environment.path)
  }
  async function list() {
    const forgetMissing = keepOnly()
    const found = await remote.collect()
    if (!current()) return []
    forgetMissing(found)
    return inOrder([...found.values()]).map((target) => rowOf(idOf(target), target, now()))
  }
  const pulls = remotePulls({ source: sources.pulls, remote, current, now })
  const pullSessions = pullSessionAccess({
    sources,
    sessions,
    remote,
    targetOf: pulls.targetOf,
    at: pulls.at,
    idOf: idForPull,
    projectOf: projects.idOf
  })
  const pullBackend = createPullBackend(pulls, pullSessions, projects)
  const starts = remoteStarts({
    sessions,
    sources,
    remote,
    projects,
    current,
    gate,
    begun,
    continued: remoteContinuation(sources, remote, targetOf),
    inPull: pullSessions.startIn
  })

  /** Die Session, an die eine Eingabe geht, oder warum es sie dafür nicht gibt. */
  function select(id: string, authorized = () => true, order?: import('./native-chat').DeviceOrder) {
    const target = targetOf(id)
    if (!target) return { reason: 'gone' } as const
    if (!writable(target)) return { reason: current() ? 'closed' : 'gone' } as const
    const { session, environment } = target
    const { cwd, worktree } = session
    function valid() {
      const latest = targetOf(id)
      return (
        authorized() &&
        !!latest &&
        writable(latest) &&
        latest.environment.path === environment.path &&
        latest.session.cwd === cwd &&
        latest.session.worktree === worktree
      )
    }
    if (session.kind !== 'native') return { reason: 'unsuited' } as const
    const find = () => sessions.find(environment.path, session.id)
    const found = find()
    if ('reason' in found || found.value.snapshot.phase === 'ended') return { reason: 'gone' } as const
    return nativeAccess(
      steering,
      sessions,
      found.value,
      () => {
        if (!valid()) return false
        const latest = find()
        return 'value' in latest && latest.value === found.value && latest.value.snapshot.phase !== 'ended'
      },
      sources.promptText,
      async (path) =>
        (await sources.dataFolder?.credentials(
          resolve(cwd, path),
          { kind: 'device' },
          { projects: [cwd, environment.path] }
        )) === true,
      gate,
      order && stopped ? { ...order, stopped } : order,
      async () =>
        (await remote.allowed(target)) &&
        found.value.entry.environment === environment.path &&
        found.value.entry.cwd === cwd &&
        session.cwd === cwd &&
        session.worktree === worktree
    )
  }
  function readable(id: string, authorized?: () => boolean, order?: import('./native-chat').DeviceOrder) {
    const chosen = select(id, authorized, order)
    return 'reason' in chosen ? undefined : chosen
  }
  async function readNow(id: string): Promise<RemoteView | undefined> {
    const target = targetOf(id)
    const view =
      target && (!target.open || target.session.kind !== 'native')
        ? await reading.read(target)
        : await readable(id)?.read()
    if (!target || !view || !continuable(target, view)) return view
    const project = projects.idOf(target.environment.path)
    return project === undefined ? view : { ...view, continueIn: project }
  }
  async function read(id: string) {
    if (!current()) return
    const view = await readNow(id)
    if (view || !targetOf(id)) return current() ? view : undefined
    // Das Projekt kann inzwischen auf- oder zugegangen sein: Die Session behält ihre Kennung.
    await list()
    return current() ? readNow(id) : undefined
  }
  const backend: Pick<RemoteChat, 'list' | 'read' | 'earlier' | 'watch'> = {
    list,
    read,
    async earlier(id, before) {
      const target = targetOf(id)
      const page = target && current() ? await reading.earlier(target, before) : undefined
      // Trennen oder Ausblenden gilt auch, während gelesen wird.
      return current() && targetOf(id) ? page : undefined
    },

    watch(id, changed) {
      const target = targetOf(id)
      if (target) {
        if (target.session.kind === 'native') {
          const found = sessions.find(target.environment.path, target.session.id)
          if ('value' in found) return found.value.subscribe(changed, changed)
        }
      }
      const native = sessions.overview.onChanged(changed)
      const other = sources.list.onListed(changed)
      return {
        dispose() {
          native.dispose()
          other.dispose()
        }
      }
    }
  }
  function connected(connection?: DeviceConnection): RemoteChat {
    return sessionClient(
      connection,
      {
        ...backend,
        withToken,
        id: remoteProfileId(sources.profile),
        current,
        starts: startClient(connection),
        pulls: pullClient(connection, pulls.available, pullBackend),
        grants: grantClient(connection),
        ...writeClient(connection, (id) => {
          const target = targetOf(id)
          if (target && target.session.kind !== 'native') return 'remote.input'
          return readable(id)?.canSteer() ? 'sessions.steer' : 'sessions.send'
        })
      },
      kind
    )
  }
  return connected()
}
