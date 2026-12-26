/** Welche Chats auf dem Handy nach ihrem Ende stehen bleiben (remote-control/20, 67). */
import { originsOf } from '../sessions'
import type { NativeItem, RemoteSources } from './sources'

/**
 * Ob ein beendeter Chat mit der nächsten Nachricht weitergeht: jeder im Gesprächsbaum, der einer Idee, jeder, den Minimap
 * weckt (remote-control/124), und jeder, dessen Lauf abriss (remote-control/55). Den hat niemand beendet; ohne das verschwände er vom Handy.
 */
export const goesOn = (
  { entry, snapshot }: Pick<NativeItem, 'entry' | 'snapshot'>,
  wakes: Pick<RemoteSources['wakes'], 'of'>
): boolean =>
  !!entry.idea ||
  !!entry.branch ||
  originsOf(entry).length > 0 ||
  !!entry.main ||
  !!wakes.of(snapshot.sessionId) ||
  (snapshot.phase === 'ended' && snapshot.lastRun?.result.kind === 'unknown')
