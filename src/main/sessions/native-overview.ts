import type { AbsolutePath, SessionId } from '../../shared/brands'
import type { Session, SessionList } from '../../shared/session'
import { nativeStatus } from '../../shared/sessions/native-session'
import type { NativeReply } from '../ports/native-agent-provider'
import type { NativeEntry } from './native-store'
import type { NativeReason } from '../../shared/sessions/native-values'

function summary(entry: NativeEntry): Session {
  const { snapshot, history } = entry.conversation
  const turn = history.at(-1)
  const model = snapshot.phase === 'active' ? snapshot.config.model : snapshot.lastRun?.config.model
  const lastMessage = turn?.prompt.slice(0, 500)
  const text: string[] = []
  let size = 0
  if (turn && snapshot.phase !== 'active')
    for (let i = turn.events.length - 1; i >= 0 && size < 800; i--) {
      const event = turn.events[i]
      if (event?.kind === 'text-delta') {
        text.unshift(event.text.slice(size - 800))
        size += event.text.length
      }
    }
  return {
    id: snapshot.sessionId,
    kind: 'native',
    providerId: snapshot.providerId,
    hasNativeDraft: hasDraft(entry),
    cwd: entry.cwd,
    worktree: entry.cwd === entry.environment ? undefined : entry.cwd,
    archived: false,
    status: nativeStatus(snapshot),
    location: snapshot.phase === 'ended' ? 'nowhere' : 'app',
    origin: 'app',
    model,
    lastActivity: entry.lastActivity ?? 0,
    title: entry.title || history[0]?.prompt.slice(0, 100),
    lastMessage,
    recentMessages: text.length ? [text.join('')] : []
  }
}

function hasDraft({ draft }: NativeEntry) {
  return !!draft && !!(draft.text || draft.quote || draft.references.length || draft.items.length)
}

type Overview = SessionList & { reason?: NativeReason }
type Listener = (list: Overview) => void
export function nativeOverview(entries: () => NativeReply<NativeEntry[]>, save: () => NativeReply<true>) {
  let revision = 0
  const listeners = new Map<Listener, AbsolutePath>()
  function list(root: AbsolutePath): Overview {
    const read = entries()
    if ('reason' in read) return { revision, sessions: [], reason: read.reason }
    return {
      revision,
      sessions: read.value
        .filter((item) => item.environment === root)
        .map(summary)
        .sort((a, b) => b.lastActivity - a.lastActivity)
    }
  }
  function follow(root: AbsolutePath, listener: Listener) {
    listeners.set(listener, root)
    return { dispose: () => void listeners.delete(listener) }
  }
  function changed(root: AbsolutePath) {
    revision++
    for (const [listener, path] of listeners) if (root === path) listener(list(path))
  }
  function rename(root: AbsolutePath, id: SessionId, title: string): NativeReply<true> {
    const read = entries()
    if ('reason' in read) return read
    const item = read.value.find((entry) => entry.environment === root && entry.conversation.snapshot.sessionId === id)
    if (!item) return { reason: 'missing' }
    const before = item.title
    item.title = title.trim()
    const result = save()
    if ('reason' in result) item.title = before
    else changed(root)
    return result
  }
  return { list, follow, changed, rename }
}
