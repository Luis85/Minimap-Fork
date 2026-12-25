/** Welche Chats auf dem Handy nach ihrem Ende stehen bleiben (remote-control/20, 29). */
import type { NativeItem } from './sources'

/**
 * Ob ein beendeter Chat mit der nächsten Nachricht weitergeht: der Hauptchat, der einer Idee und jeder, dessen Lauf
 * abriss (remote-control/55). Den hat niemand beendet; ohne das verschwände er vom Handy.
 */
export const goesOn = ({ entry, snapshot }: Pick<NativeItem, 'entry' | 'snapshot'>): boolean =>
  !!entry.idea || !!entry.main || (snapshot.phase === 'ended' && snapshot.lastRun?.result.kind === 'unknown')
