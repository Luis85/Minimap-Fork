/**
 * Der Hauptchat eines Projekts (remote-control/29, 43): das eine lange Gespräch mit dem Agenten von Minimap, das der
 * Rechner und das Handy gemeinsam führen. Er steht am gespeicherten Chat; wer ihn archiviert oder löscht, beginnt danach neu.
 */
import type { AbsolutePath, SessionId } from '../../shared/brands'
import type { NativeSnapshot } from '../../shared/sessions/native-session'
import type { NativeEntry } from '../ports/native-history'
import type { NativeReply } from '../ports/native-agent-provider'
import type { NativeConversation } from './native-conversation'
import type { NativeSessions } from './native-sessions'

/** So heißt der mitgelieferte Agent (M6), in jeder Sprache. */
const MAIN_CHAT_TITLE = 'Minimap'

/** Der Hauptchat unter den Chats eines Projekts. Stehen zwei da, gilt der jüngere, der andere als Session. */
export function mainEntry(entries: readonly NativeEntry[]): NativeEntry | undefined {
  const found = entries.filter(({ main, archived }) => main && !archived)
  return found.sort((a, b) => (b.lastActivity ?? 0) - (a.lastActivity ?? 0))[0]
}

export function mainChatOf(sessions: Pick<NativeSessions, 'relations'>, root: AbsolutePath): SessionId | undefined {
  const entries = sessions.relations(root)
  return 'reason' in entries ? undefined : mainEntry(entries.value)?.conversation.snapshot.sessionId
}

/**
 * Macht einen eben geöffneten Chat zum Hauptchat, außer das Projekt hat inzwischen einen. Prüfen und Merken geschehen
 * in einem Zug: So entstehen auch dann nicht zwei, wenn Rechner und Handy gleichzeitig beginnen.
 */
export function claimMainChat(sessions: Pick<NativeSessions, 'relations'>, { entry }: NativeConversation): boolean {
  if (mainChatOf(sessions, entry.environment)) return false
  Object.assign(entry, { main: true, title: MAIN_CHAT_TITLE })
  return true
}

/** Der Hauptchat des Projekts für den Rechner; fehlt er, ein leerer im Hauptordner, den die erste Nachricht beginnt. */
export async function openMainChat(
  sessions: NativeSessions,
  root: AbsolutePath,
  provider: NativeSnapshot['providerId']
): Promise<NativeReply<SessionId>> {
  const known = mainChatOf(sessions, root)
  if (known) return { value: known }
  const opened = await sessions.open(root, undefined, provider)
  if ('reason' in opened) return opened
  const { sessionId } = opened.value.snapshot
  const found = sessions.find(root, sessionId)
  if ('reason' in found) return found
  if (claimMainChat(sessions, found.value)) {
    const saved = sessions.saveLinks()
    sessions.overview.changed(root)
    return 'reason' in saved ? saved : { value: sessionId }
  }
  await found.value.close()
  sessions.deleteHistory(root, sessionId)
  const other = mainChatOf(sessions, root)
  return other ? { value: other } : { reason: 'busy' }
}

/**
 * Leert den Hauptchat (remote-control/60): Das Gespräch endet und bleibt als gewöhnliche Session stehen, benannt nach
 * seinem ersten Auftrag; danach hat das Projekt keinen Hauptchat, bis der nächste beginnt. Nie mitten in einem Lauf.
 */
export async function clearMainChat(
  sessions: Pick<NativeSessions, 'saveLinks' | 'overview'>,
  item: Pick<NativeConversation, 'entry' | 'snapshot' | 'running' | 'close'>
): Promise<NativeReply<true>> {
  const { entry } = item
  if (!entry.main) return { reason: 'wrong-session' }
  if (item.running()) return { reason: 'busy' }
  if (item.snapshot.phase !== 'ended') {
    const closed = await item.close()
    if ('reason' in closed) return closed
  }
  Object.assign(entry, { main: undefined, title: undefined })
  const saved = sessions.saveLinks()
  sessions.overview.changed(entry.environment)
  return saved
}
