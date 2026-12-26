/** Der Katalog verwendet die Start- und Beendigungswege des Kerns. Eine Übergabe liest nur den eigenen Ordner. */
import { randomUUID } from 'node:crypto'
import * as v from 'valibot'
import type { SessionStartInput, SessionStartReason } from '../../shared/agent-api/operations/manage-sessions'
import { sessionIdFrom, absolutePathSchema, type AbsolutePath, type SessionId } from '../../shared/brands'
import { isAccountStop } from '../../shared/cli-calls/types'
import { pathPlatformFor, sameFolder } from '../../shared/path-containment'
import type { PromptTextOf } from '../../shared/prompts/text-of'
import { providerId } from '../../shared/sessions/native-values'
import type { SessionCommands } from '../agent-api'
import type { NativeFolders } from '../ports/native-folders'
import type { ProviderRegistry, SessionOwnership } from '../providers'
import type { ImplOf } from '../../shared/capabilities'
import { renameSession, type RenameDependencies } from '../rename'
import { resolveFolder } from '../environment'
import {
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
import { localOwner } from './headless'

interface Parts {
  dependencies: NewSessionDependencies
  native: NativeSessions
  sessions: Pick<Sessions, 'sessionHistory' | 'cwdInEnvironment'>
  book: SessionRegister
  rename: RenameDependencies
  ownership: SessionOwnership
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
function failure(reason: string) {
  if (isAccountStop(reason)) return { reason }
  if (reason === 'busy' || reason === 'folder-busy' || reason === 'session-busy') return busy
  if (reason === 'missing-folder') return missing
  return reason === 'permission-required' || reason === 'invalid-input' ? denied : unavailable
}

export function catalogSessionCommands(parts: Parts): SessionCommands {
  const { native, book, dependencies, sessions } = parts
  const platform = pathPlatformFor(dependencies.platform.id)
  async function promptOf(
    root: AbsolutePath,
    input: SessionStartInput
  ): Promise<{ value: string } | { reason: SessionStartReason }> {
    if (!input.source) return { value: input.prompt }
    const source = book.get(input.source)
    if (source?.place.environment !== root) return { reason: 'not-found' } as const
    const reply = await sessionHandover(
      {
        native: source.kind === 'native' ? native : undefined,
        historyOf: sessions.sessionHistory,
        cwdInEnvironment: sessions.cwdInEnvironment,
        promptText: parts.promptText
      },
      root,
      {
        sessionId: source.backend.catalogueId ?? source.backend.handles.at(-1)!,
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
    const result = await provisionChatWorktree(
      dependencies,
      root,
      { kind: 'new', ...input.worktree },
      localOwner(() => !signal.aborted),
      signal,
      (cwd) =>
        !signal.aborted &&
        native.permits(root, { kind: input.kind, instanceId: input.provider }, v.parse(absolutePathSchema, cwd))
    )
    return result.ok ? result.path : undefined
  }
  async function chat(
    root: AbsolutePath,
    cwd: string,
    input: SessionStartInput,
    prompt: string,
    signal: AbortSignal
  ): Promise<StartResult> {
    const id = v.parse(providerId, input.provider)
    const provider = native.providerFor(id)
    const offered = await provider?.capabilities()
    if (!provider || !offered || 'reason' in offered) return unavailable
    const options = native.permittedOptions(root, provider.id, offered.value)
    const model = input.model ?? options.models[0]?.id
    if (!model || !options.models.some((item) => item.id === model) || !options.profiles.includes('read-only'))
      return denied
    const list = await native.folders(root)
    if ('reason' in list) return failure(list.reason)
    const folder = list.value.find((item) => sameFolder(item.path, cwd, platform))
    if (!folder) return missing
    if (signal.aborted) return unavailable
    const opened = await native.open(root, folder.key, id)
    if ('reason' in opened) return failure(opened.reason)
    const sessionId = opened.value.snapshot.sessionId
    const found = native.find(root, sessionId)
    if ('reason' in found) return unavailable
    const result = await found.value.start(
      {
        sessionId,
        commandId: randomUUID(),
        prompt,
        references: [],
        options: { model, profile: 'read-only', effort: null }
      },
      async () => !signal.aborted,
      false,
      () => !signal.aborted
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
  return {
    async start(root, input, signal) {
      if ((input.pullRequest && input.worktree) || ((input.pullRequest || input.worktree) && input.directory))
        return missing
      const provider = parts.providers.resolve(input.provider)
      if (!provider) return unavailable

      if (input.kind === 'terminal' && !provider.terminal) return unavailable
      const off = native.accountStop(root, v.parse(providerId, input.provider), root)
      if (off) return { reason: off }
      const direct =
        input.kind === 'terminal' && provider.terminal?.strategy === 'direct' ? provider.terminal : undefined
      const id = sessionIdFrom(randomUUID())!
      const lease = direct ? parts.ownership.reserve(id, 'direct') : undefined
      if (direct && !lease) return busy
      let handed = false
      try {
        const prompt = await promptOf(root, input)
        if ('reason' in prompt) return prompt
        if (!prompt.value.trim() || signal.aborted) return unavailable
        const cwd = await place(root, input, signal)
        if (!cwd) return input.pullRequest || input.worktree ? { reason: 'no-worktree' } : missing
        if (signal.aborted) return unavailable
        let result: StartResult
        if (direct && lease) {
          const path = v.parse(absolutePathSchema, cwd)
          const allowed = () =>
            lease.current() &&
            !signal.aborted &&
            parts.providers.resolve(input.provider)?.terminal === direct &&
            native.permits(root, { kind: 'terminal', instanceId: input.provider }, path)
          const stop = native.accountStop(root, v.parse(providerId, input.provider), path)
          if (stop) return { reason: stop }
          if (!allowed()) return denied
          const folder = await parts.folders.claimWriter(root, path, { kind: 'direct', label: id })
          if ('reason' in folder) return failure(folder.reason)
          try {
            if (!allowed()) return denied
            const built = await direct.launch(path, {}, prompt.value)
            if ('reason' in built) return failure(built.reason)
            if (!allowed()) return denied
            if (!input.worktree && (await place(root, input, signal)) !== path) return missing
            if (!allowed()) return denied
            handed = await parts.terminals.startCoreDirect(
              {
                environment: root,
                id,
                cwd: path,
                command: built.value,
                instanceId: input.provider,
                folderUse: folder.value
              },
              lease
            )
            if (!handed) return unavailable
            result = { value: id }
          } finally {
            if (!handed) folder.value.dispose()
          }
        } else result = await (input.kind === 'native' ? chat : terminal)(root, cwd, input, prompt.value, signal)
        if ('reason' in result) return result
        const session = result.value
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
      } finally {
        if (!handed) lease?.release(true)
      }
    },
    async edit(root, row, name) {
      const session = row.id
      if (row.kind === 'native') {
        const found = native.find(root, session)
        if ('reason' in found) return { reason: 'not-found' }
        if (name !== undefined) {
          if ('reason' in native.overview.rename(root, session, name)) return unavailable
          book.change(session, { title: name })
        } else {
          const state = found.value.snapshot
          if (state.phase === 'active') {
            const stopped = await found.value.interrupt({ sessionId: session, runId: state.runId })
            if ('reason' in stopped) return busy
          }
          if ('reason' in (await found.value.close())) return busy
          native.overview.list(root)
        }
      } else if (name !== undefined) {
        if (!(await renameSession(parts.rename, root, session, name, false)).ok) return busy
        book.change(session, { title: name })
      } else if (parts.terminals.isDirectTerminal(session)) {
        if (await parts.terminals.closeTerminal(session)) return busy
      } else return unavailable
      return { ok: true, value: { session } }
    }
  }
}
