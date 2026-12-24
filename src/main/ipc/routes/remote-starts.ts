/**
 * Was das Handy für eine neue Session sieht und aufruft (remote-control/10): die offenen Projekte, das Angebot des
 * Rechners je Projekt und der Start. Die Regeln des Starts stehen in `remote-start.ts`; hier werden aus Kennungen
 * des Handys Projekte des Rechners, ohne ihm Pfade zu nennen.
 */
import type { AbsolutePath, SessionId } from '../../../shared/brands'
import type { RemoteOffer, RemoteRow, RemoteStart, RemoteStarted } from '../../../shared/remote'
import type { RemoteStarts } from '../../ports/remote-control'
import type { OpenEnvironment } from '../../ports/window-registry'
import type { NativeSessions } from '../../sessions'
import type { ContextGate } from '../../work-contexts'
import type { ChatWorktrees } from './chat-worktree'
import type { ContinuationSource, remoteContinuation } from './remote-continuation'
import type { RemoteSources } from './remote-control'
import { remoteProviders } from './remote-offer'
import type { PullStart } from './remote-pull-sessions'
import type { remoteSessions } from './remote-sessions'
import { sessionStarter } from './remote-start'

export interface RemoteStartSources {
  /** Das Standardkonto des Ordners für Claude, wie bei jedem Start ohne Wahl eines Kontos. */
  account(root: AbsolutePath): string | undefined
  worktrees: ChatWorktrees
}

interface StartsParts {
  sessions: NativeSessions
  sources: RemoteSources
  remote: Pick<ReturnType<typeof remoteSessions>, 'openProjects' | 'pageOf'>
  /** Ob die Freigabe noch läuft. */
  current: () => boolean
  gate?: ContextGate | undefined
  begun(environment: OpenEnvironment, id: SessionId): RemoteRow | undefined
  /** Die erste Nachricht aus der Session, die der neue Chat fortsetzt. */
  continued: ReturnType<typeof remoteContinuation>
  /** Ort und Verknüpfung einer Session, die in einem Pull Request beginnt. */
  inPull(id: string, root: AbsolutePath): PullStart
}

/** So lange gilt ein gelesenes Angebot: Das Handy fragt nach, während die Anbieter noch antworten. */
const FRESH_MS = 5000

export function remoteStarts(parts: StartsParts): RemoteStarts & { idOf(root: AbsolutePath): string | undefined } {
  const { sessions, sources, remote, current, gate, begun, continued, inPull } = parts
  const { account, worktrees } = sources.start
  const providers = remoteProviders(sessions, account)
  const starter = sessionStarter({
    sessions,
    providers,
    worktrees,
    platform: sources.pathPlatform,
    pageOf: (root) => (current() ? remote.pageOf(root) : undefined),
    gate,
    log: sources.log
  })
  const ids = new Map<AbsolutePath, string>()
  const reading = new Map<AbsolutePath, { offer: Promise<RemoteOffer>; until: number }>()

  const projects = () =>
    (current() ? remote.openProjects() : []).map((environment) => {
      const { path, name } = environment
      const id = ids.get(path) ?? crypto.randomUUID()
      ids.set(path, id)
      return { id, name, environment }
    })
  const projectOf = (id: string) => projects().find((project) => project.id === id)?.environment

  async function read(root: AbsolutePath): Promise<RemoteOffer> {
    const [worktree, offered] = await Promise.all([worktrees.available(root).catch(() => false), providers.list(root)])
    return { worktree, providers: offered }
  }
  function offerOf(root: AbsolutePath): Promise<RemoteOffer> {
    const known = reading.get(root)
    if (known && Date.now() < known.until) return known.offer
    const entry = { offer: read(root), until: Infinity }
    reading.set(root, entry)
    const settle = () => {
      entry.until = Date.now() + FRESH_MS
    }
    void entry.offer.then(settle, settle)
    return entry.offer
  }

  const messageOf = (root: AbsolutePath, prompt: string, source: ContinuationSource | undefined) => async () =>
    source ? continued(source, root, prompt) : { value: prompt }

  async function start(input: RemoteStart, authorized: () => boolean): Promise<RemoteStarted> {
    const environment = projectOf(input.project)
    if (!environment) return { reason: 'closed' }
    const { request, provider, model, effort, profile, folder } = input
    const root = environment.path
    const pull = typeof folder === 'object' ? inPull(folder.pull, root) : undefined
    const place = pull
      ? ({ kind: 'existing', find: pull.find } as const)
      : ({ kind: folder === 'worktree' ? 'new-worktree' : 'main' } as const)
    const prompt = messageOf(root, input.prompt, input.source)
    const order = { request, root, provider, model, effort, profile, place, prompt, link: pull?.link }
    const started = await starter.begin(order, authorized)
    if ('reason' in started) return started
    const row = begun(environment, started.value)
    return row ? { row, ...(started.unlinked && { unlinked: true }) } : { reason: 'failed' }
  }

  return {
    /** Die Kennung eines offenen Projekts. */
    idOf: (root) => projects().find(({ environment }) => environment.path === root)?.id,
    projects: () => projects().map(({ id, name }) => ({ id, name })),
    async offer(id) {
      const environment = projectOf(id)
      return environment && offerOf(environment.path)
    },
    start
  }
}
