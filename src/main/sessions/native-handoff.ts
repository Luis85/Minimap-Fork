import type { AbsolutePath, SessionId } from '../../shared/brands'
import {
  terminalPrompt,
  type HandoffRequest,
  type HandoffDraft,
  type Destination,
  type HandoffInfo
} from '../../shared/sessions/native-handoff'
import type { NativeReply } from '../ports/native-agent-provider'
import type { NativeConversation } from './native-conversation'
import type { NativeEntry } from './native-store'
import type { NativeSessions } from './native-sessions'

export type LaunchHandoff = (
  root: AbsolutePath,
  target: AbsolutePath,
  request: HandoffRequest,
  permitted: () => boolean
) => Promise<NativeReply<SessionId>>
const missing = { reason: 'missing' } as const
const denied = { reason: 'permission-required' } as const
const busy = { reason: 'busy' } as const
const unclear = { reason: 'unclear' } as const

function describe(entry: NativeEntry, id: string): Destination {
  const { sessionId, providerId } = entry.conversation.snapshot
  return {
    id,
    kind: 'native',
    sessionId,
    providerId,
    name: entry.title || entry.conversation.history[0]?.prompt.slice(0, 100) || String(providerId),
    cwd: entry.cwd
  }
}
function linked(entries: NativeEntry[], source: NativeEntry) {
  const result: Destination[] = []
  const id = source.conversation.snapshot.sessionId
  for (const entry of entries) {
    if (entry.parentLink?.sessionId === id && ['fork', 'handoff'].includes(entry.parentLink.kind))
      result.push(describe(entry, entry.parentLink.id))
    if (
      source.parentLink?.sessionId === entry.conversation.snapshot.sessionId &&
      ['fork', 'handoff'].includes(source.parentLink.kind)
    )
      result.push(describe(entry, source.parentLink.id))
  }
  return [...result, ...(source.transfers?.terminals ?? [])]
}

export function createHandoffs(sessions: NativeSessions) {
  const running = new Set<SessionId>()
  function terminalSource(root: AbsolutePath, id: string): NativeReply<Destination> {
    const list = sessions.relations(root)
    if ('reason' in list) return list
    for (const entry of list.value) {
      const link = entry.transfers?.terminals.find((item) => item.sessionId === id)
      if (link) return { value: describe(entry, link.id) }
    }
    return missing
  }
  function info(source: NativeConversation): NativeReply<HandoffInfo> {
    const list = sessions.relations(source.entry.environment)
    if ('reason' in list) return list
    const links = linked(list.value, source.entry)
    const pending = source.entry.transfers?.pending
    const done = pending && links.some((item) => item.id === pending.request.id)
    return { value: { links, ...(pending && !done ? { pending } : {}) } }
  }
  function authorized(entry: NativeEntry, input: HandoffDraft) {
    const { environment, cwd } = entry
    const instanceId = entry.conversation.snapshot.providerId
    return (
      sessions.permits(environment, { instanceId, kind: 'native', preview: true, handoff: true }, cwd) &&
      sessions.permits(
        environment,
        { instanceId: input.providerId, kind: input.kind, preview: input.kind === 'native', handoff: true },
        input.folder.path
      )
    )
  }
  function remember(source: NativeConversation, input: HandoffDraft): NativeReply<true> {
    if (running.has(input.sessionId) || source.running() || source.snapshot.sequence !== input.sequence) return busy
    if (!authorized(source.entry, input)) return denied
    const previous = source.entry.transfers
    source.entry.transfers = { pending: { request: input, unclear: false }, terminals: previous?.terminals ?? [] }
    const result = sessions.saveLinks()
    if ('reason' in result) source.entry.transfers = previous
    return result
  }
  async function chat(
    root: AbsolutePath,
    input: HandoffRequest,
    permitted: () => boolean
  ): Promise<NativeReply<SessionId>> {
    const provider = sessions.providerFor(input.providerId)
    if (!provider || !input.accountId) return { reason: 'unsupported' }
    const result = await sessions.openLinked(root, input.folder.path, input.folder.key, provider, {
      permitted,
      accountId: input.accountId,
      text: input.text,
      name: input.name,
      references: input.files.map((entry) => ({ kind: 'file', entry })),
      parentLink: { kind: 'handoff', sessionId: input.sessionId, id: input.id }
    })
    return 'reason' in result ? result : { value: result.value.snapshot.sessionId }
  }
  async function dispatch(
    entry: NativeEntry,
    input: HandoffRequest,
    permitted: () => boolean,
    launch?: LaunchHandoff
  ): Promise<NativeReply<Destination>> {
    const { kind, id, name, providerId, folder } = input
    const root = entry.environment
    if (kind === 'terminal' && (!launch || terminalPrompt(input.text, input.files).length > 30000))
      return { reason: 'unsupported' }
    const previous = entry.transfers
    const { confirmed: _confirmed, accountId: _account, ...request } = input
    const stored = { pending: { request, unclear: kind === 'terminal' }, terminals: previous?.terminals ?? [] }
    entry.transfers = stored
    const saved = sessions.saveLinks()
    if ('reason' in saved) {
      entry.transfers = previous
      return saved
    }
    const target =
      kind === 'native' ? await chat(root, input, permitted) : await launch!(root, folder.path, input, permitted)
    if ('reason' in target) {
      stored.pending.unclear = target.reason === 'unclear'
      sessions.saveLinks()
      return target
    }
    const link: Destination = { kind, id, name, providerId, sessionId: target.value, cwd: folder.path }
    const terminals = kind === 'terminal' ? [...stored.terminals, link] : stored.terminals
    entry.transfers = { terminals }
    if ('reason' in sessions.saveLinks() && kind === 'terminal') return unclear
    return { value: link }
  }
  async function send(
    source: NativeConversation,
    input: HandoffRequest,
    alive: () => boolean,
    launch?: LaunchHandoff
  ): Promise<NativeReply<Destination>> {
    const entry = source.entry
    if (running.has(input.sessionId) || source.running() || source.snapshot.sequence !== input.sequence) return busy
    if (!authorized(entry, input)) return denied
    const view = info(source)
    if ('reason' in view) return view
    if (view.value.links.some((link) => link.id === input.id)) return { reason: 'invalid-input' }
    if (view.value.pending?.unclear && view.value.pending.request.id === input.id) return unclear
    running.add(input.sessionId)
    try {
      const claim = await sessions.claimFolder(entry.environment, input.folder.key, input.kind === 'terminal')
      if ('reason' in claim) return claim
      try {
        if (claim.value.path !== input.folder.path) return { reason: 'missing-folder' }
        const permitted = () =>
          alive() && !source.running() && source.snapshot.sequence === input.sequence && authorized(entry, input)
        if (!permitted()) return denied
        return await dispatch(entry, input, permitted, launch)
      } finally {
        claim.value.dispose()
      }
    } catch {
      return unclear
    } finally {
      running.delete(input.sessionId)
    }
  }
  return { info, terminalSource, send, remember }
}
