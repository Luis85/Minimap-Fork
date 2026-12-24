import { startNative } from './start-native'
import type { ContextGate } from '../../work-contexts'
import type { RemoteAction, RemoteRow, RemoteSettings, RemoteView } from '../../../shared/remote'
import type { Disposable } from '../../ports/disposable'
import type { Logger } from '../../ports/logger'
import type { RemoteChat, RemoteControl, RemoteShare } from '../../ports/remote-control'
import type { NativeSessions, Sessions } from '../../sessions'
import type { Terminals } from '../../terminal'
import type { OpenEnvironment, WindowRegistry } from '../../ports/window-registry'
import type { SessionId } from '../../../shared/brands'
import type { PathPlatform } from '../../../shared/path-containment'
import { handoverTask } from '../../../shared/prompts/handover'
import type { PromptTextOf } from '../../../shared/prompts/text-of'
import type { Environment } from '../../../shared/environment'
import { sessionRank } from '../../../shared/session'
import { nativeStatus } from '../../../shared/sessions/native-session'
import { isUnattended } from '../../../shared/sessions/native-values'
import { continuable, remoteContinuation } from './remote-continuation'
import { remoteReading } from './remote-reading'
import { terminalAccess } from './remote-terminal'
import { identityOf, remoteSessions, rowOf, type RemoteTarget } from './remote-sessions'
import { remotePulls, type PullSource } from './remote-pulls'
import { pullSessionAccess, type PullSessionSource } from './remote-pull-sessions'
import { remoteStarts, type RemoteStartSources } from './remote-starts'

type Item = Extract<ReturnType<NativeSessions['find']>, { value: unknown }>['value']
export interface RemoteSources {
  host?: RemoteControl | undefined
  profile: string
  pathPlatform: PathPlatform
  registry: Pick<WindowRegistry, 'environmentPages'>
  /** Die zuletzt geöffneten Projekte, für die Namen der geschlossenen. */
  recentEnvironments(): readonly Environment[]
  permitted(root: string, cwd: string, model?: string): boolean
  /** Was ein Start vom Handy braucht (remote-control/10). */
  start: RemoteStartSources
  /** Wer die Pull Requests anbietet (remote-control/12), bei jeder Frage neu gelesen; ohne Anbieter nichts. */
  pulls: PullSource
  /** Wer ihre Worktrees und Sessions kennt (remote-control/13), ebenso. */
  pullSessions: PullSessionSource
  /** Die Prompttexte aus dem einen Dienst, für die Übergabe an einen neuen Chat (remote-control/11). */
  promptText: PromptTextOf
  log: Pick<Logger, 'error'>
  list: Partial<Pick<Sessions, 'onListed' | 'keepWatching'>> &
    Pick<
      Sessions,
      | 'sessionInEnvironment'
      | 'listedNow'
      | 'environmentList'
      | 'runningElsewhere'
      | 'listedAfresh'
      | 'cwdInEnvironment'
      | 'sessionHistory'
    >
  terminals: Partial<Pick<Terminals, 'observeOutput'>> &
    Pick<Terminals, 'terminalForInput' | 'terminalOwner' | 'beginPrompt' | 'endPrompt' | 'isChanging'>
}
async function optionsFor(item: Item, sessions: NativeSessions) {
  const state = item.snapshot
  const config = state.phase === 'active' ? state.config : state.lastRun?.config
  if (config) {
    if (isUnattended(config.profile)) {
      if (state.phase === 'active') return
      return { model: config.model, effort: config.effort, profile: 'read-only' as const }
    }
    const { model, effort, profile } = config
    return { model, effort, profile }
  }
  return initialOptions(item, sessions)
}
async function initialOptions(item: Item, sessions: NativeSessions) {
  const state = item.snapshot
  const root = item.entry.environment
  const provider = sessions.providerFor(state.providerId)
  if (!provider || !sessions.canProbe(root, state.providerId)) return
  const reply = await provider.capabilities()
  if ('reason' in reply) return
  const permitted = sessions.permittedOptions(root, state.providerId, reply.value)
  const model = permitted.models[0]
  if (!model || !permitted.profiles.includes('read-only')) return
  return { model: model.id, effort: null, profile: 'read-only' as const }
}

/** Die letzten Beiträge. Was ein Chat aus einer anderen Session übernahm, bleibt am Rechner; hier steht der Auftrag. */
function history(item: Item, promptText: PromptTextOf) {
  const turns: RemoteView['turns'] = []
  for (const turn of item.entry.conversation.history.slice(-12)) {
    let row = { prompt: handoverTask(turn.prompt, promptText).slice(-4000), answer: '' }
    turns.push(row)
    for (const event of turn.events) {
      if (event.kind === 'text-delta') row.answer = (row.answer + event.text).slice(-16000)
      if (event.kind === 'steered') {
        row = { prompt: event.text.slice(-4000), answer: '' }
        turns.push(row)
      }
    }
  }
  return turns.slice(-12)
}

/** Laufende Textausgabe entwertet eine Nachricht nicht. Ein neuer Lauf oder eine Rückfrage schon. */
function messageVersion(item: Item) {
  const state = item.snapshot
  if (state.phase !== 'active') return state.sequence
  const turn = item.entry.conversation.history.at(-1)
  return (
    turn?.events.findLast(
      (event) =>
        event.kind === 'started' || event.kind === 'steered' || event.kind === 'resolved' || event.kind === 'requested'
    )?.sequence ?? state.sequence
  )
}

function pendingRequests(state: Extract<Item['snapshot'], { phase: 'active' }>) {
  return state.pending.map((request) => ({
    ...request,
    runId: state.runId,
    canApprove:
      state.config.profile === 'approval' &&
      (request.kind === 'file' ||
        request.kind === 'tool' ||
        (request.kind === 'command' && state.config.shell === true))
  }))
}

/** Nur ein Lauf, dessen Ende nicht schon verlangt ist. */
function runningId(item: Item) {
  const state = item.snapshot
  return state.phase === 'active' && !state.control ? { runId: state.runId } : {}
}

function nativeAccess(
  sessions: NativeSessions,
  item: Item,
  current: () => boolean,
  promptText: PromptTextOf,
  gate?: ContextGate
) {
  const status = () => nativeStatus(item.snapshot)
  const writable = () =>
    status() === 'free' ||
    (status() === 'running' &&
      item.snapshot.phase === 'active' &&
      !item.snapshot.control &&
      !!sessions.providerFor(item.snapshot.providerId)?.steer)
  return {
    async read(): Promise<RemoteView | undefined> {
      const before = messageVersion(item)
      const options = await optionsFor(item, sessions)
      if (!current()) return
      return {
        sequence: before,
        ...(item.snapshot.phase === 'active' && !item.snapshot.control && { requests: pendingRequests(item.snapshot) }),
        ...runningId(item),
        status: status(),
        turns: history(item, promptText),
        writable: !!options && writable() && before === messageVersion(item)
      }
    },
    async act(input: RemoteAction) {
      const state = item.snapshot
      if (input.decision === 'interrupt') {
        // Der Lauf genügt als Bindung: Was er inzwischen schrieb, ändert nichts daran, dass er anhalten soll.
        if (!current() || state.phase !== 'active' || state.runId !== input.runId) return false
        return 'value' in (await item.interrupt({ sessionId: state.sessionId, runId: state.runId }))
      }
      if (
        !('runId' in input) ||
        !current() ||
        state.phase !== 'active' ||
        state.runId !== input.runId ||
        messageVersion(item) !== input.sequence
      )
        return false
      const request = state.pending.find(
        (value) => value.requestId === input.requestId && value.actionId === input.actionId
      )
      if (!request) return false
      const { subject, actionId, requestId } = request
      const target = { sessionId: state.sessionId, runId: state.runId, subject, actionId, requestId }
      const answer = await item.answer(
        input.decision === 'reply'
          ? { ...target, decision: input.decision, text: input.text }
          : { ...target, decision: input.decision },
        current
      )
      return 'value' in answer
    },
    async send(prompt: string, sequence: number) {
      const state = item.snapshot
      if (!current() || !writable() || messageVersion(item) !== sequence) return false
      const options = await optionsFor(item, sessions)
      const valid = () => current() && messageVersion(item) === sequence && writable()
      if (!options || !valid()) return false
      const result =
        state.phase === 'active'
          ? await item.steer({ sessionId: state.sessionId, runId: state.runId, text: prompt })
          : await startNative(
              item,
              {
                sessionId: state.sessionId,
                commandId: crypto.randomUUID(),
                expectedSequence: sequence,
                options,
                prompt,
                references: []
              },
              gate,
              valid,
              valid
            )
      return 'value' in result
    }
  }
}

function directory(
  sessions: NativeSessions,
  sources: RemoteSources,
  current: () => boolean,
  gate?: ContextGate
): RemoteChat {
  const targets = new Map<string, RemoteTarget>()
  const keys = new Map<string, string>()
  const remote = remoteSessions(sessions, sources)
  const reading = remoteReading(sessions, sources, remote)
  const terminal = terminalAccess(sources, (session, environment) => reading.read({ session, environment, open: true }))
  function idOf(target: RemoteTarget): string {
    const identity = identityOf(target.session)
    const id = keys.get(identity) ?? crypto.randomUUID()
    keys.set(identity, id)
    targets.set(id, target)
    return id
  }
  /** Die Zeile einer eben begonnenen Session, damit das Handy sie öffnet, ohne auf die Liste zu warten. */
  function begun(environment: OpenEnvironment, sessionId: SessionId): RemoteRow | undefined {
    const session = sessions.overview.list(environment.path).sessions.find(({ id }) => id === sessionId)
    const target = session && { environment, open: true, session }
    return target && rowOf(idOf(target), target)
  }
  /** Nur dann darf vom Handy etwas ankommen: Die Freigabe läuft, und das Projekt der Session hat ein Fenster. */
  function writable({ open, environment }: RemoteTarget) {
    return open && current() && remote.isOpen(environment.path)
  }
  async function list() {
    // Was erst während des Lesens dazukommt, stammt aus einem neueren Lesen und bleibt.
    const before = [...keys]
    const found = await remote.collect()
    if (!current()) return []
    for (const [identity, id] of before)
      if (!found.has(identity)) {
        keys.delete(identity)
        targets.delete(id)
      }
    const shown = [...found.values()].map((target) => ({ id: idOf(target), target }))
    return shown
      .sort((a, b) => b.target.session.lastActivity - a.target.session.lastActivity)
      .map(({ id, target }) => rowOf(id, target))
      .sort((a, b) => sessionRank[a.status] - sessionRank[b.status])
  }
  function select(id: string, authorized = () => true) {
    const target = targets.get(id)
    if (!target || !writable(target)) return
    const { session, environment } = target
    function valid() {
      const latest = targets.get(id)
      return authorized() && !!latest && writable(latest) && latest.environment.path === environment.path
    }
    if (session.kind !== 'native') return terminal(session, environment, valid)
    const find = () => sessions.find(environment.path, session.id)
    const found = find()
    if ('reason' in found || found.value.snapshot.phase === 'ended') return
    return nativeAccess(
      sessions,
      found.value,
      () => {
        if (!valid()) return false
        const latest = find()
        return 'value' in latest && latest.value === found.value && latest.value.snapshot.phase !== 'ended'
      },
      sources.promptText,
      gate
    )
  }
  const pulls = remotePulls({ source: sources.pulls, remote, current })
  const projectOf = (root: RemoteTarget['environment']['path']) => starts.idOf(root)
  const pullSessions = pullSessionAccess({
    sources,
    sessions,
    remote,
    targetOf: pulls.targetOf,
    at: pulls.at,
    idOf,
    projectOf
  })
  const starts = remoteStarts({
    sessions,
    sources,
    remote,
    current,
    gate,
    begun,
    continued: remoteContinuation(sources, remote, (id) => targets.get(id)),
    inPull: pullSessions.startIn
  })
  async function readNow(id: string): Promise<RemoteView | undefined> {
    const target = targets.get(id)
    const view = await (target?.open === false ? reading.read(target) : select(id)?.read())
    if (!target || !view || !continuable(target, view)) return view
    const project = starts.idOf(target.environment.path)
    return project === undefined ? view : { ...view, continueIn: project }
  }
  async function read(id: string) {
    if (!current()) return
    const view = await readNow(id)
    if (view || !targets.has(id)) return current() ? view : undefined
    // Das Projekt kann inzwischen auf- oder zugegangen sein: Die Session behält ihre Kennung.
    await list()
    return current() ? readNow(id) : undefined
  }
  return {
    id: 'minimap-app:' + sources.profile,
    current,
    list,
    read,
    async earlier(id, before) {
      const target = targets.get(id)
      const page = target && current() ? await reading.earlier(target, before) : undefined
      // Trennen oder Ausblenden gilt auch, während gelesen wird.
      return current() && targets.has(id) ? page : undefined
    },
    starts,
    pulls: { available: pulls.available, list: pulls.list, read: pulls.read, sessions: pullSessions.list },
    watch(id, changed) {
      const target = targets.get(id)
      if (target) {
        if (target.session.kind === 'native') {
          const found = sessions.find(target.environment.path, target.session.id)
          if ('value' in found) return found.value.subscribe(changed, changed)
        } else {
          const listener = sources.terminals.observeOutput?.(target.session.id, changed)
          if (listener) return listener
        }
      }
      const native = sessions.overview.onChanged(changed)
      const other = sources.list.onListed?.(changed)
      return {
        dispose() {
          native.dispose()
          other?.dispose()
        }
      }
    },
    async act(input, authorized) {
      return select(input.id, authorized)?.act(input) ?? false
    },
    async send(id, prompt, sequence, authorized) {
      return select(id, authorized)?.send(prompt, sequence) ?? false
    }
  }
}

export function remoteShares(
  host: RemoteControl | undefined,
  sessions: NativeSessions,
  sources?: RemoteSources,
  gate?: ContextGate
) {
  /** `watching`: Solange die Freigabe läuft, fragt Minimap den Status der Sessions auch ohne Fenster ab. */
  type Slot = { share?: RemoteShare; watching?: Disposable | undefined }
  let slot: Slot | undefined
  function stop() {
    const previous = slot
    slot = undefined
    previous?.watching?.dispose()
    previous?.share?.dispose()
  }
  function inspect() {
    const share = slot?.share
    return share
      ? {
          url: share.url,
          code: share.code,
          remembered: share.remembered(),
          ...(share.details && { details: share.details() })
        }
      : ({ reason: 'off' } as const)
  }
  async function manage({ device, invite, control, start: starts }: RemoteSettings) {
    const share = slot?.share
    if (!share) return { reason: 'off' } as const
    if (device) {
      const rights = {
        ...(control !== undefined && { control }),
        ...(starts !== undefined && { start: starts })
      }
      await share.manage?.(device, Object.keys(rights).length ? rights : undefined)
    }
    if (invite) share.invite?.()
    return inspect()
  }
  async function change(settings: RemoteSettings) {
    const { enabled, forget, inspect: query, invite, device } = settings
    if (query) return inspect()
    if (device || invite) return manage(settings)
    if (!enabled) {
      const old = slot?.share
      stop()
      if (forget) await old?.forget()
      return { reason: 'off' } as const
    }
    return start()
  }
  async function start() {
    if (slot) return inspect()
    if (!host || !sources) return { reason: 'unavailable' } as const
    const owner: Slot = { watching: sources.list.keepWatching?.() }
    slot = owner
    const current = () => slot === owner
    const result = await host(directory(sessions, sources, current, gate))
    if ('reason' in result) {
      if (current()) stop()
      return result
    }
    if (!current()) {
      result.dispose()
      return { reason: 'off' } as const
    }
    owner.share = result
    return inspect()
  }
  return { change, dispose: stop }
}
