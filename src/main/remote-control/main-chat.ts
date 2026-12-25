/**
 * Der Hauptchat eines Projekts (remote-control/29): das eine lange Gespräch mit dem Agenten von Minimap, mit dem die
 * Handyseite beginnt. Er steht am gespeicherten Chat; wer ihn am Rechner archiviert oder löscht, beginnt danach neu.
 */
import type { AbsolutePath, SessionId } from '../../shared/brands'
import type { NativeSessions } from '../sessions'
import type { NativeItem } from './sources'

/** So heißt der mitgelieferte Agent (M6), in jeder Sprache. */
export const MAIN_CHAT_TITLE = 'Minimap'

/** Der Hauptchat des Projekts. Stehen durch gleichzeitige Starts zwei da, gilt der jüngere, der andere als Session. */
export function mainChatOf(sessions: Pick<NativeSessions, 'relations'>, root: AbsolutePath): SessionId | undefined {
  const entries = sessions.relations(root)
  if ('reason' in entries) return
  const found = entries.value.filter(({ main, archived }) => main && !archived)
  return found.sort((a, b) => (b.lastActivity ?? 0) - (a.lastActivity ?? 0))[0]?.conversation.snapshot.sessionId
}

/** Ob ein beendeter Chat mit der nächsten Nachricht weitergeht: der Hauptchat und der einer Idee. */
export const goesOn = ({ entry }: Pick<NativeItem, 'entry'>): boolean => !!entry.idea || !!entry.main
