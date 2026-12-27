import { DEFAULT_PROVIDER_ID } from '../../shared/agent-provider'
import { parse } from 'valibot'
import { absolutePathSchema, type AbsolutePath, type SessionId } from '../../shared/brands'
import type { Session } from '../../shared/session'
import type { SessionRecord } from '../../shared/sessions/session-record'
import type { NativeSessions } from './native-sessions'
import { historyInEnvironment } from './session-history'
import type { SessionRegister } from './session-register'
import type { Sessions } from './sessions'

/** Eine Einzelabfrage darf einen alten Verlauf lesen, ohne ihn wieder im Register anzumelden. */
function transient(root: AbsolutePath, row: Session): SessionRecord {
  const native = row.kind === 'native'
  const ended = row.status === 'ended'
  return {
    id: row.id,
    kind: native ? 'native' : 'terminal',
    place: { environment: root, cwd: parse(absolutePathSchema, row.cwd) },
    backend: { handles: [row.id], provider: row.providerId ?? DEFAULT_PROVIDER_ID },
    origin: { source: row.origin, automatic: row.automatic },
    title: row.title ?? '',
    holder: native ? 'core' : 'external',
    source: native ? 'harness' : 'provider-poll',
    lifecycle: ended ? 'ended' : 'unreconciled',
    activity: row.status === 'ended' ? 'free' : (row.status ?? 'unknown'),
    ...(ended && { reason: 'exited' }),
    createdAt: row.lastActivity,
    updatedAt: row.lastActivity,
    seq: 0,
    fence: 0,
    writer: null,
    observers: []
  }
}

export async function lookupSession(
  book: Pick<SessionRegister, 'get'>,
  native: Pick<NativeSessions['overview'], 'list'>,
  sessions: Pick<Sessions, 'environmentSessions' | 'cwdInEnvironment' | 'isHiddenSession'>,
  root: AbsolutePath,
  id: SessionId,
  onListFailure?: (error: unknown) => void
): Promise<SessionRecord | undefined> {
  const chat = native.list(root).sessions.find((row) => row.id === id)
  const known = book.get(id)
  if (chat) return known?.place.environment === root ? known : transient(root, chat)
  if (known?.kind === 'native') return
  // Der Transcript-Pfad wird unabhängig von der Liste für diesen Ordner geprüft.
  const rows = await sessions.environmentSessions(root).catch((error: unknown) => {
    if (!onListFailure) throw error
    onListFailure(error)
    return []
  })
  const current = book.get(id)
  const handle = current?.backend.catalogueId ?? current?.backend.handles.at(-1) ?? id
  if (current?.place.environment === root) {
    if (current.kind === 'terminal' && (await sessions.isHiddenSession(handle))) return
    return current
  }
  const cwd = await sessions.cwdInEnvironment(root, id)
  if (!cwd) return
  const row = rows.find((item) => item.id === id)
  return transient(root, row ?? { id, cwd, archived: false, lastActivity: 0, status: 'ended' })
}

type HistorySource = Pick<Sessions, 'sessionHistory' | 'cwdInEnvironment'>
type NativeHistorySource = Pick<NativeSessions, 'find'>

async function historyFrom(
  native: NativeHistorySource | undefined,
  sessions: HistorySource,
  root: AbsolutePath,
  id: SessionId
) {
  const { cwdInEnvironment, sessionHistory: historyOf } = sessions
  const read = await historyInEnvironment({ native, cwdInEnvironment, historyOf }, root, id)
  return 'value' in read ? read.value : []
}

/** Der Verlauf eines Chats der App; leer, wenn er nicht zu dieser Umgebung gehört. */
export const nativeHistory = async (
  native: NativeHistorySource,
  sessions: HistorySource,
  root: AbsolutePath,
  id: SessionId
) => ('reason' in native.find(root, id) ? [] : historyFrom(native, sessions, root, id))

/** Der Verlauf einer Terminal-Session aus der Datei des Anbieters; leer, wenn ihr Ordner nicht zu dieser Umgebung gehört. */
export const terminalHistory = (sessions: HistorySource, root: AbsolutePath, id: SessionId) =>
  historyFrom(undefined, sessions, root, id)
