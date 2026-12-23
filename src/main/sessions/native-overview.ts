import type { AbsolutePath, SessionId } from '../../shared/brands'
import type { Session, SessionList } from '../../shared/session'
import { nativeStatus, type NativeEvent, type NativeSnapshot } from '../../shared/sessions/native-session'
import { isAccountStop, type AccountStop } from '../../shared/cli-calls/types'
import type { NativeReply } from '../ports/native-agent-provider'
import type { NativeEntry } from './native-store'
import { createStateSource } from '../page/state-source'
import type { NativeReason } from '../../shared/sessions/native-values'

/** Von hinten lesen, damit lange Antworten nur bis zum Vorschaulimit Arbeit machen. */
function recentText(events: readonly NativeEvent[] = []) {
  const text: string[] = []
  let remaining = 800
  for (let i = events.length - 1; i >= 0 && remaining > 0; i--) {
    const event = events[i]
    if (event?.kind !== 'text-delta') continue
    text.unshift(event.text.slice(-remaining))
    remaining -= event.text.length
  }
  return text.length ? [text.join('')] : []
}

/** Eine fortgesetzte Session steht nie unsichtbar im Archiv. */
function archived({ archived, conversation }: NativeEntry) {
  return !!archived && conversation.snapshot.phase === 'ended'
}

/** Der Status in der Liste; hielt die Zugangsprüfung die ruhende Session an, braucht sie den Nutzer. */
function shownStatus(snapshot: NativeSnapshot, uncertain: boolean, denied?: AccountStop) {
  if (denied && snapshot.phase !== 'active') return { status: 'needs-you', waitingFor: denied } as const
  return { status: uncertain ? undefined : nativeStatus(snapshot) }
}

function summary(entry: NativeEntry, accountNumber: number, denied?: AccountStop): Session {
  const { snapshot, history } = entry.conversation
  const uncertain = snapshot.phase === 'ended' && snapshot.lastRun?.result.kind === 'unknown'
  const turn = history.at(-1)
  const model = snapshot.phase === 'active' ? snapshot.config.model : snapshot.lastRun?.config.model
  const lastMessage = turn?.prompt.slice(0, 500)
  return {
    id: snapshot.sessionId,
    kind: 'native',
    providerId: snapshot.providerId,
    accountNumber,
    hasNativeDraft: hasDraft(entry),
    cwd: entry.cwd,
    worktree: entry.cwd === entry.environment ? undefined : entry.cwd,
    archived: archived(entry),
    ...shownStatus(snapshot, uncertain, denied),
    location: uncertain ? undefined : snapshot.phase === 'ended' ? 'nowhere' : 'app',
    origin: 'app',
    model,
    lastActivity: entry.lastActivity ?? 0,
    title: entry.title || history[0]?.prompt.slice(0, 100),
    lastMessage,
    recentMessages: snapshot.phase === 'active' ? [] : recentText(turn?.events)
  }
}

function hasDraft({ draft }: NativeEntry) {
  return (
    !!draft &&
    !!(
      draft.mail ||
      draft.review ||
      draft.plan ||
      draft.planning ||
      draft.text ||
      draft.quote ||
      draft.references.length ||
      draft.items.length
    )
  )
}

interface Attempts {
  entry: NativeEntry
  start(...args: never[]): Promise<NativeReply<unknown>>
  resume(): Promise<NativeReply<unknown>>
}
type Overview = SessionList & { reason?: NativeReason }
type Listener = (list: Overview) => void
export function nativeOverview(
  entries: () => NativeReply<NativeEntry[]>,
  save: () => NativeReply<true>,
  unsaved?: (entry: NativeEntry) => boolean
) {
  let revision = 0
  const accounts = new Map<string, number>()
  /** Sessions, die die Zugangsprüfung zuletzt anhielt (mehrere-konten/04); nur im Speicher, der nächste Start prüft neu. */
  const denied = new WeakMap<NativeEntry, AccountStop>()
  function summarize(entry: NativeEntry) {
    const { providerId, accountId } = entry.conversation.snapshot
    const key = JSON.stringify([providerId, accountId])
    const number = accounts.get(key) ?? accounts.size + 1
    accounts.set(key, number)
    const row = summary(entry, number, denied.get(entry))
    if (unsaved?.(entry)) row.historyUnsaved = true
    return row
  }
  const listeners = new Map<Listener, AbsolutePath>()
  const changes = createStateSource<[root: AbsolutePath]>()
  function onChanged(listener: (root: AbsolutePath) => void) {
    return changes.on(listener)
  }
  function list(root: AbsolutePath): Overview {
    const read = entries()
    if ('reason' in read) return { revision, sessions: [], unavailable: true, reason: read.reason }
    return {
      revision,
      sessions: read.value
        .filter((item) => item.environment === root)
        .map(summarize)
        .sort((a, b) => b.lastActivity - a.lastActivity)
    }
  }
  function follow(root: AbsolutePath, listener: Listener) {
    listeners.set(listener, root)
    return { dispose: () => void listeners.delete(listener) }
  }
  function changed(root: AbsolutePath) {
    revision++
    changes.emit(root)
    for (const [listener, path] of listeners) if (root === path) listener(list(path))
  }
  function noteAccess(entry: NativeEntry, result: NativeReply<unknown>) {
    const before = denied.get(entry)
    if ('value' in result) denied.delete(entry)
    // Ein anderer Grund, etwa „belegt“, sagt nichts über den Zugang.
    else if (isAccountStop(result.reason)) denied.set(entry, result.reason)
    if (denied.get(entry) !== before) changed(entry.environment)
  }
  /** Hielt die Zugangsprüfung einen Start oder das Fortsetzen an, steht die Session auf „braucht dich“ mit dem Grund. */
  function tracked<T extends Attempts>(item: T): T {
    const { entry, start, resume } = item
    // In dieselbe Unterhaltung: Eine Kopie hielte ihre Getter auf dem Stand von jetzt an.
    return Object.assign(item, {
      async start(...args: Parameters<T['start']>) {
        const result = await start(...args)
        noteAccess(entry, result)
        return result
      },
      async resume() {
        const result = await resume()
        noteAccess(entry, result)
        return result
      }
    })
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
  return { list, follow, onChanged, changed, rename, tracked }
}
