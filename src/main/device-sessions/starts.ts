/**
 * Was das Handy für eine neue Session sieht und aufruft (remote-control/10): die offenen Projekte, das Angebot des
 * Rechners je Projekt und der Start. Die Regeln des Starts stehen in `session-start.ts`; hier werden aus Kennungen
 * des Handys Projekte des Rechners, ohne ihm Pfade zu nennen.
 */
import { createHash } from 'node:crypto'
import type { AbsolutePath, SessionId } from '../../shared/brands'
import { composeIdea } from '../../shared/prompts/idea'
import type { RemoteProvider, RemoteRow, RemoteStart, RemoteStarted } from '../../shared/remote'
import type { RemoteStartRefusal } from '../../shared/remote/start-refusal'
import type { StartProgress } from '../../shared/remote/start-steps'
import { ideaArea, type NativeIdea } from '../../shared/sessions/native-idea'
import { sameFolder } from '../../shared/path-containment'
import { textDigest } from '../../shared/util/text-digest'
import { shortMemory } from '../../shared/util/short-memory'
import type { DeviceStarts } from '../ports/device-orders'
import type { OpenEnvironment } from '../ports/window-registry'
import type { NativeSessions } from '../sessions'
import type { ContextGate } from '../work-contexts'
import type { remoteBranches } from './branches'
import type { remoteContinuation } from './continuation'
import type { RemoteSources } from './sources'
import type { Mentions } from './mentions'
import { remoteProviders } from './offer'
import type { projectIds } from './phone-ids'
import type { BesideStart, PullStart } from './pull-sessions'
import type { remoteSessions } from './visible-sessions'
import { sessionStarter, type FirstMessage } from './session-start'

interface StartsParts {
  sessions: NativeSessions
  sources: RemoteSources
  remote: Pick<ReturnType<typeof remoteSessions>, 'isOpen' | 'allowedProject'>
  projects: ReturnType<typeof projectIds>
  mentions: Pick<Mentions, 'resolve'>
  /** Ob die Freigabe noch läuft. */
  current: () => boolean
  gate?: ContextGate | undefined
  begun(environment: OpenEnvironment, id: SessionId): Promise<RemoteRow | undefined>
  /** Die erste Nachricht aus der Session, die der neue Chat fortsetzt. */
  continued: ReturnType<typeof remoteContinuation>
  /** Die erste Nachricht eines Zweigs. */
  branched: ReturnType<typeof remoteBranches>
  /** Der Ordner des Chats mit dieser Kennung, solange es ihn gibt. */
  folderOf(id: string): AbsolutePath | undefined
  /** Ob neben diesem Chat jemand beginnen darf. */
  besideOf(id: string): BesideStart | undefined
  /** Ort und Verknüpfung einer Session, die in einem Pull Request beginnt. */
  inPull(id: string, root: AbsolutePath, question?: string): PullStart
}

/** So lange gilt ein gelesenes Angebot: Das Handy fragt nach, während die Anbieter noch antworten. */
const FRESH_MS = 5000

/**
 * Aus Text und Herkunft statt gewürfelt: Wer dieselbe Idee nach einem Fehler noch einmal schickt, bekommt denselben
 * Worktree; zwei Konzepte aus verschiedenen Zweigen bekommen auch ohne eigenen Text verschiedene.
 */
const markOf = ({ prompt, branches }: RemoteStart): string => {
  const from = branches ? JSON.stringify(branches) : ''
  return createHash('sha256')
    .update(prompt + from)
    .digest('hex')
    .slice(0, 4)
}

/** Fingerabdruck des ganzen Auftrags ohne seine Kennung, auch der Anhänge (remote-control/449). */
const printOf = ({ request: _request, ...order }: RemoteStart): string => textDigest(JSON.stringify(order))

/** Der Text, der so auch im Verlauf steht; eine Idee, ein Zweig und eine Übergabe setzen ihre Nachricht erst zusammen. */
const writtenOf = ({ prompt, source, branches }: RemoteStart, { answers, idea }: Purpose): string | undefined =>
  source || branches || answers || idea ? undefined : prompt

function placeOf(folder: RemoteStart['folder'], idea: NativeIdea | undefined) {
  if (idea) return { kind: 'new-worktree', idea } as const
  return { kind: folder === 'worktree' ? 'new-worktree' : 'main' } as const
}

/** Was die gewählte Stelle für den neuen Chat bedeutet. */
interface Purpose {
  pull: PullStart | undefined
  /** Er beantwortet eine Frage des Autopiloten in `pull`. */
  answers: PullStart | undefined
  idea: NativeIdea | undefined
}

/** Ob sich Ort, Herkunft und Profil widersprechen. */
function contradicts({ profile, folder, branches, source }: RemoteStart, { pull, answers, idea }: Purpose): boolean {
  // Der Agent einer Idee schreibt Plan und Tickets, der einer Antwort das Ticket; nur lesend entstünde nichts.
  if ((idea || answers) && profile === 'read-only') return true
  // Ein Zweig arbeitet im Ordner seines Vorgängers; mehrere haben keinen gemeinsamen.
  if (folder === 'branch' && branches?.length !== 1) return true
  return !!branches && !!(pull || source)
}

type Connections = Pick<RemoteProvider, 'id' | 'state'>[]

export function remoteStarts(parts: StartsParts): DeviceStarts {
  const {
    sessions,
    sources,
    remote,
    projects,
    mentions,
    current,
    gate,
    begun,
    continued,
    branched,
    folderOf,
    besideOf,
    inPull
  } = parts
  const { account, worktrees } = sources.start
  const providers = remoteProviders(sessions, account)
  const starter = sessionStarter({
    sessions,
    providers,
    worktrees,
    platform: sources.pathPlatform,
    allowed: remote.allowedProject,
    ownerOf: (root) => (current() && remote.isOpen(root) ? sources.ownerOf(root) : undefined),
    gate,
    promptText: sources.promptText,
    log: sources.log
  })
  const connected = shortMemory<Connections>(() => FRESH_MS, sources.clock.now)
  const offered = shortMemory<RemoteProvider[]>(() => FRESH_MS, sources.clock.now)
  const available = shortMemory<boolean>(() => FRESH_MS, sources.clock.now)
  const states = (root: AbsolutePath) => connected(root, () => providers.connections(root))
  async function worktree(id: string) {
    const project = await projects.checked(id)
    return !!project && available(project.path, () => worktrees.available(project.path).catch(() => false))
  }
  /** Ob im Hauptordner gerade jemand schreibt. */
  async function shared(id: string) {
    const project = await projects.checked(id)
    const folders = project && (await sessions.folders(project.path).catch(() => undefined))
    if (!project || !folders || 'reason' in folders) return false
    return folders.value.some(({ path, busy }) => busy && sameFolder(path, project.path, sources.pathPlatform))
  }
  async function connection(id: string) {
    const project = await projects.checked(id)
    return project && states(project.path)
  }
  async function capabilities(id: string) {
    const project = await projects.checked(id)
    if (!project) return
    const root = project.path
    return offered(root, async () => providers.list(root, await states(root)))
  }

  const messageOf =
    (
      root: AbsolutePath,
      { prompt, source, branches }: RemoteStart,
      idea: NativeIdea | undefined,
      answers?: PullStart
    ) =>
    async (): Promise<FirstMessage | RemoteStartRefusal> => {
      if (answers) return answers.message(prompt)
      const first = branches
        ? branched(branches, root, prompt)
        : source
          ? await continued(source, root, prompt)
          : { value: prompt }
      if (!idea || 'reason' in first) return first
      return { ...first, value: composeIdea(first.value, idea.area, sources.promptText) }
    }

  function purposeOf(input: RemoteStart, root: AbsolutePath): Purpose {
    const { folder } = input
    if (typeof folder === 'object') {
      const pull = inPull(folder.pull, root, folder.question)
      return { pull, answers: folder.question === undefined ? undefined : pull, idea: undefined }
    }
    const idea = folder === 'idea' ? { area: ideaArea(input.prompt, markOf(input)) } : undefined
    return { pull: undefined, answers: undefined, idea }
  }

  /** Der Ordner des Vorgängers `session`, solange neben ihm jemand beginnen darf. */
  const besidePlace = (session: string, near: BesideStart | undefined) => async () => {
    const refused = await near?.refusal()
    if (refused) return refused
    const value = folderOf(session)
    return value ? { value } : ({ reason: 'changed' } as const)
  }

  /** Wo er beginnt, und wer diesen Ordner bis dahin für ihn hält. */
  function placed({ folder, branches }: RemoteStart, { pull, answers, idea }: Purpose) {
    if (pull) return { place: { kind: 'existing', find: pull.find, alone: !!answers }, holder: pull } as const
    if (folder !== 'branch') return { place: placeOf(folder, idea), holder: undefined }
    const session = branches?.[0]?.session ?? ''
    const near = besideOf(session)
    return { place: { kind: 'existing', find: besidePlace(session, near) }, holder: near } as const
  }

  /** Was das Handy erfährt: die Zeile des Chats, auch die des ersten Versuchs, oder warum keiner begann. */
  async function answered(
    environment: OpenEnvironment,
    started: Awaited<ReturnType<typeof starter.begin>>
  ): Promise<RemoteStarted> {
    if ('first' in started) {
      const first = await begun(environment, started.first)
      return { reason: 'begun', ...(first && { chat: first.id }) }
    }
    if ('reason' in started) return started
    const row = await begun(environment, started.value)
    return row ? { row, ...(started.unlinked && { unlinked: true }) } : { reason: 'failed' }
  }

  async function start(
    input: RemoteStart,
    authorized: () => boolean,
    report?: (progress: StartProgress) => void,
    cancelled?: AbortSignal,
    by?: string
  ): Promise<RemoteStarted> {
    const environment = await projects.checked(input.project)
    if (!environment) return { reason: 'closed' }
    const { request, provider, model, effort, profile, images, files } = input
    const root = environment.path
    const purpose = purposeOf(input, root)
    if (contradicts(input, purpose)) return { reason: 'changed' }
    const { pull, answers, idea } = purpose
    const { place, holder } = placed(input, purpose)
    const order = {
      ...{ provider, model, effort, profile, images, files },
      request,
      print: printOf(input),
      written: writtenOf(input, purpose),
      by,
      root,
      place,
      tree: !pull && !input.source,
      prompt: messageOf(root, input, idea, answers),
      mentions: () => mentions.resolve(root, input.mentions),
      link: pull?.link
    }
    const release = holder?.hold()
    const started = await starter.begin(order, authorized, report, cancelled).finally(() => release?.())
    return answered(environment, started)
  }

  return { worktree, shared, connection, capabilities, start, known: starter.known }
}
