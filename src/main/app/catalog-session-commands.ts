/** Der Katalog verwendet die Start- und Beendigungswege des Kerns. Eine Übergabe liest nur den eigenen Ordner. */
import { randomUUID } from 'node:crypto'
import * as v from 'valibot'
import type { SessionStartInput, SessionStartReason } from '../../shared/agent-api/operations/manage-sessions'
import { absolutePathSchema, type AbsolutePath, type SessionId } from '../../shared/brands'
import { isAccountStop } from '../../shared/cli-calls/types'
import { pathPlatformFor, sameFolder } from '../../shared/path-containment'
import type { PromptTextOf } from '../../shared/prompts/text-of'
import { providerId } from '../../shared/sessions/native-values'
import type { SessionCommands } from '../agent-api'
import type { NativeFolders } from '../ports/native-folders'
import type { ProviderPolicy, ProviderRegistry, SessionOwnership } from '../providers'
import type { ImplOf } from '../../shared/capabilities'
import { renameSession, type RenameDependencies } from '../rename'
import { resolveFolder } from '../environment'
import {
  endNative,
  startNewSession,
  provisionChatWorktree,
  sessionHandover,
  type SessionRegister,
  type Sessions,
  type NativeSessions,
  type NewSessionDependencies
} from '../sessions'
import type { Terminals } from '../terminal'
import { reserveAutomaticFolder } from './autopilot-parts'
import { sessionStartRequests } from './session-start-requests'
import { reserveDirectStart } from './catalog-direct-start'
import { localOwner } from './headless'

interface Parts {
  needsApproval(root: AbsolutePath): Promise<boolean>
  stop(id: SessionId): Promise<{ ok: boolean }>
  dependencies: NewSessionDependencies
  native: NativeSessions
  sessions: Pick<Sessions, 'sessionHistory' | 'cwdInEnvironment'>
  book: SessionRegister
  rename: RenameDependencies
  ownership: SessionOwnership
  terminalAllowed: ProviderPolicy['terminal']
  terminals: Pick<Terminals, 'closeTerminal' | 'isDirectTerminal' | 'startCoreDirect'>
  providers: Pick<ProviderRegistry, 'resolve'>
  folders: NativeFolders
  pulls(): ImplOf<'pull-request-sessions', 'main'> | undefined
  promptText: PromptTextOf
}
const unavailable = { reason: 'unavailable' } as const
const busy = { reason: 'session-busy' } as const
const missing = { reason: 'no-folder' } as const
const denied = { reason: 'permission-required' } as const
type StartResult = { value: SessionId } | { reason: SessionStartReason }
/** Wie ein gescheiterter Start im Katalog heißt; was fehlt, ist `unavailable`. */
const START_FAILURES: Readonly<Partial<Record<string, { reason: SessionStartReason }>>> = {
  busy,
  'folder-busy': busy,
  'session-busy': busy,
  'missing-folder': missing,
  'permission-required': denied,
  'invalid-input': denied
}
const failure = (reason: string) => (isAccountStop(reason) ? { reason } : (START_FAILURES[reason] ?? unavailable))

export function catalogSessionCommands(parts: Parts): SessionCommands {
  const { native, book, dependencies, sessions } = parts
  const platform = pathPlatformFor(dependencies.platform.id)
  async function promptOf(
    root: AbsolutePath,
    input: SessionStartInput
  ): Promise<{ value: string } | { reason: SessionStartReason }> {
    if (!input.source) return { value: input.prompt }
    const source = book.get(input.source)
    const local = source?.place.environment === root ? source : undefined
    const chat = local?.kind === 'native' || (!local && 'value' in native.find(root, input.source))
    if (!local && !chat && !(await sessions.cwdInEnvironment(root, input.source)))
      return { reason: 'not-found' } as const
    const reply = await sessionHandover(
      {
        native: chat ? native : undefined,
        historyOf: sessions.sessionHistory,
        cwdInEnvironment: sessions.cwdInEnvironment,
        promptText: parts.promptText
      },
      root,
      {
        sessionId: local?.backend.catalogueId ?? local?.backend.handles.at(-1) ?? input.source,
        prompt: input.prompt,
        parts: { ask: true, latest: true, files: true }
      }
    )
    if ('value' in reply) return reply
    return { reason: reply.reason === 'too-large' ? 'history-too-large' : 'no-history' } as const
  }
  async function place(root: AbsolutePath, input: SessionStartInput, signal: AbortSignal) {
    if (input.pullRequest) {
      const result = await parts.pulls()?.place({ root, id: input.pullRequest })
      if (!result || 'reason' in result || !result.value.worktree) return
      const path = result.value.worktree
      return dependencies.worktrees.rootsOf(root).find((item) => sameFolder(item, path, platform))
    }
    if (!input.worktree) return resolveFolder(dependencies.files, root, input.directory)
    if (await parts.needsApproval(root)) return { reason: 'setup-approval' } as const
    const result = await provisionChatWorktree(
      dependencies,
      root,
      { kind: 'new', ...input.worktree },
      localOwner(() => !signal.aborted),
      signal,
      (cwd) =>
        !signal.aborted &&
        (input.kind === 'terminal'
          ? parts.terminalAllowed(root, cwd, input.model, input.provider)
          : native.permits(root, { kind: input.kind, instanceId: input.provider }, v.parse(absolutePathSchema, cwd)))
    )
    if (result.ok) return result.path
    return {
      reason: result.failure.kind === 'setup-approval' ? ('setup-approval' as const) : ('no-worktree' as const),
      ...(result.worktree && { detail: { worktree: result.worktree } })
    }
  }
  async function optionsFor(root: AbsolutePath, input: SessionStartInput) {
    if (input.kind === 'terminal')
      return input.model || (!input.prompt.trim() && !input.source) ? denied : { value: input }
    const id = v.parse(providerId, input.provider)
    const provider = native.providerFor(id)
    const offered = await provider?.capabilities()
    if (!provider || !offered || 'reason' in offered) return unavailable
    const options = native.permittedOptions(root, provider.id, offered.value)
    const model = input.model ?? options.models[0]?.id
    if (!model || !options.models.some((item) => item.id === model) || !options.profiles.includes('read-only'))
      return denied
    return { value: { ...input, model } }
  }
  async function chat(
    root: AbsolutePath,
    cwd: string,
    input: SessionStartInput,
    prompt: string,
    signal: AbortSignal,
    by?: string
  ): Promise<StartResult> {
    const id = v.parse(providerId, input.provider)
    const model = input.model
    if (!model) return denied
    const list = await native.folders(root)
    if ('reason' in list) return failure(list.reason)
    const folder = list.value.find((item) => sameFolder(item.path, cwd, platform))
    if (!folder) return missing
    if (signal.aborted) return unavailable
    const opened = await native.open(root, folder.key, id)
    if ('reason' in opened) return failure(opened.reason)
    const sessionId = opened.value.snapshot.sessionId
    if (!prompt.trim()) {
      native.overview.list(root)
      return { value: sessionId }
    }
    const found = native.find(root, sessionId)
    if ('reason' in found) return unavailable
    const result = await found.value.start(
      {
        sessionId,
        commandId: input.request ?? randomUUID(),
        prompt,
        references: [],
        options: { model, profile: 'read-only', effort: null }
      },
      async () => !signal.aborted,
      false,
      () => !signal.aborted,
      undefined,
      undefined,
      by
    )
    if ('value' in result || result.reason === 'unclear') {
      native.overview.list(root)
      return { value: sessionId }
    }
    if ('value' in (await found.value.close())) native.deleteHistory(root, sessionId)
    return failure(result.reason)
  }
  async function terminal(
    root: AbsolutePath,
    cwd: string,
    input: SessionStartInput,
    prompt: string,
    signal: AbortSignal
  ): Promise<StartResult> {
    const deps = {
      ...dependencies,
      literalPrompt: true,
      canLaunch: async () => !signal.aborted,
      reserveManual: (path: AbsolutePath) => reserveAutomaticFolder(parts.folders, root, path, platform)
    }
    const tree = input.worktree || input.pullRequest
    const reply = await startNewSession(
      deps,
      root,
      { providerId: input.provider, folder: tree ? '' : input.directory, prompt },
      // Kein Fenster wird diesen Hintergrundstart übernehmen.
      localOwner(() => false),
      undefined,
      undefined,
      tree ? { kind: 'existing', path: cwd } : undefined,
      undefined,
      signal
    )
    return reply.ok ? { value: reply.sessionId } : failure(reply.failure.kind)
  }
  type Reply = Awaited<ReturnType<SessionCommands['start']>>
  function previous(root: AbsolutePath, matches: (id?: string) => boolean) {
    const row = book.snapshot().records.find((item) => item.place.environment === root && matches(item.origin.request))
    if (row) return { session: row.id, command: row.origin.request }
    const entries = native.relations(root)
    if ('reason' in entries) return
    const saved = entries.value.find(({ conversation }) => matches(conversation.history[0]?.commandId))?.conversation
    if (saved) return { session: saved.snapshot.sessionId, command: saved.history[0]?.commandId }
    return
  }
  function validate(root: AbsolutePath, input: SessionStartInput) {
    if ((input.pullRequest && input.worktree) || ((input.pullRequest || input.worktree) && input.directory))
      return missing
    const provider = parts.providers.resolve(input.provider)
    if (!provider) return unavailable
    if (input.kind === 'terminal' && !provider.terminal) return unavailable
    const off = native.accountStop(root, v.parse(providerId, input.provider), root)
    if (off) return { reason: off }
    return
  }
  async function registered(
    root: AbsolutePath,
    input: SessionStartInput,
    session: SessionId,
    cwd: string
  ): Promise<Reply> {
    if (input.kind === 'terminal' && !book.get(session)) book.background(session, root, cwd, input.provider)
    const row = book.get(session)
    if (row?.place.environment === root)
      book.change(session, {
        origin: { ...row.origin, catalogStart: true, ...(input.request && { request: input.request }) }
      })
    const linked = input.pullRequest
      ? await parts
          .pulls()
          ?.link({ root, id: input.pullRequest, session })
          .catch(() => undefined)
      : undefined
    return {
      ok: true,
      value: { session, ...(input.pullRequest && (!linked || 'reason' in linked) && { unlinked: true as const }) }
    }
  }
  async function editChat(root: AbsolutePath, session: SessionId, name?: string) {
    const found = native.find(root, session)
    if ('reason' in found) return { reason: 'not-found' } as const
    if (name !== undefined) {
      if ('reason' in native.overview.rename(root, session, name)) return unavailable
      book.change(session, { title: name })
      return { ok: true, value: { session } } as const
    }
    if (!(await endNative(found.value))) return busy
    native.overview.list(root)
    return { ok: true, value: { session } } as const
  }
  function absentPlace(input: SessionStartInput) {
    return input.pullRequest || input.worktree ? ({ reason: 'no-worktree' } as const) : missing
  }
  async function launch(
    root: AbsolutePath,
    input: SessionStartInput,
    signal: AbortSignal,
    by?: string,
    attended = false
  ): Promise<Reply> {
    const refusal = validate(root, input)
    if (refusal) return refusal
    const backend = input.kind === 'terminal' ? parts.providers.resolve(input.provider)?.terminal : undefined
    const direct =
      backend?.strategy === 'direct'
        ? reserveDirectStart(parts, root, input, backend, signal, attended, failure)
        : undefined
    if (direct?.reason !== undefined) return direct
    try {
      const prompt = await promptOf(root, input)
      if ('reason' in prompt) return prompt
      const options = await optionsFor(root, input)
      if ('reason' in options) return options
      if (signal.aborted) return unavailable
      const cwd = await place(root, input, signal)
      if (cwd && typeof cwd !== 'string') return cwd
      if (!cwd) return absentPlace(input)
      if (signal.aborted) return unavailable
      if (
        input.kind === 'terminal' &&
        parts.providers.resolve(input.provider)?.terminal?.strategy !== backend?.strategy
      )
        return unavailable
      const result = direct
        ? await direct.start(v.parse(absolutePathSchema, cwd), prompt.value, async () => {
            if (!input.worktree) return (await place(root, input, signal)) === cwd
            const path = v.parse(absolutePathSchema, cwd)
            if (!(await resolveFolder(dependencies.files, path, ''))) return false
            return dependencies.worktrees.rootsOf(root).some((folder) => sameFolder(folder, path, platform))
          })
        : await (input.kind === 'native' ? chat : terminal)(root, cwd, options.value, prompt.value, signal, by)
      if ('reason' in result) return input.worktree ? { ...result, detail: { worktree: cwd } } : result
      return registered(root, input, result.value, cwd)
    } finally {
      direct?.dispose()
    }
  }
  return {
    start: sessionStartRequests(launch, previous),
    async edit(root, row, name) {
      const session = row.id
      if (row.kind === 'native') return editChat(root, session, name)
      if (name !== undefined) {
        if (!(await renameSession(parts.rename, root, session, name, false)).ok) return busy
        book.change(session, { title: name })
      } else if (parts.terminals.isDirectTerminal(session)) {
        if (await parts.terminals.closeTerminal(session)) return busy
      } else if (book.get(session)?.origin.catalogStart) {
        const handle = row.backend.catalogueId ?? row.backend.handles.at(-1) ?? session
        if (!(await parts.stop(handle)).ok) return busy
        book.finish(session, 'stopped')
      } else return unavailable
      return { ok: true, value: { session } }
    }
  }
}
