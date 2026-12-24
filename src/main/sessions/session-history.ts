/**
 * Der Verlauf einer Session für die Leseansicht, nur aus der Umgebung des
 * Fensters (A17), wie beim Umbenennen und Fortsetzen.
 */
import type { AbsolutePath, SessionId } from '../../shared/brands'
import type { HistoryEntry } from '../../shared/session'
import { Failed } from '../../shared/failure'
import type { NativeConversation } from './native-conversation'
import type { NativeSessions } from './native-sessions'
import { messages } from '../../shared/i18n/current'

export interface HistoryDependencies {
  /** Native Sessions: Ihr Verlauf liegt bei Minimap, nicht beim Anbieter. */
  native?: Pick<NativeSessions, 'find'> | undefined
  /** Der Arbeitsordner, wenn die Session ein Transkript hat und zur Umgebung gehört. */
  cwdInEnvironment(environmentPath: AbsolutePath, sessionId: SessionId): Promise<AbsolutePath | undefined>
  historyOf(sessionId: SessionId, authorize: () => Promise<void>): Promise<HistoryEntry[]>
}

/** Auftrag und Antworttext einer nativen Session in der Form der Leseansicht. */
function nativeEntries({ entry }: NativeConversation): HistoryEntry[] {
  return entry.conversation.history.flatMap(({ prompt, events }): HistoryEntry[] => {
    const text = events.map((event) => (event.kind === 'text-delta' ? event.text : '')).join('')
    return [
      { kind: 'message', role: 'user', text: prompt },
      { kind: 'message', role: 'assistant', text }
    ]
  })
}

export async function historyInEnvironment(
  deps: HistoryDependencies,
  environmentPath: AbsolutePath,
  sessionId: SessionId
): Promise<HistoryEntry[]> {
  const native = deps.native?.find(environmentPath, sessionId)
  if (native && 'value' in native) return nativeEntries(native.value)
  return deps.historyOf(sessionId, async () => {
    if (!(await deps.cwdInEnvironment(environmentPath, sessionId))) {
      throw new Failed('gone', messages().failures.resume.noHistory)
    }
  })
}
