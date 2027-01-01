/** Welche Chats auf dem Handy nach ihrem Ende stehen bleiben (remote-control/20, 67). */
import { originsOf } from '../sessions'
import type { ChatWake, ChatWakes } from '../ports/chat-wakes'
import type { NativeItem, RemoteSources } from './sources'

/** Ob Minimap für diesen Chat auf etwas hört oder er noch etwas erfahren soll; eine Erlaubnis allein zählt nicht. */
export const listens = (wake: ChatWake | undefined): boolean =>
  !!wake?.file || !!wake?.daily || !!wake?.events?.items.length || !!wake?.events?.news.length || !!wake?.events?.again

/** Die Chats, die Minimap noch weckt; ein abgelaufenes Abo weckt nicht mehr (remote-control/543). */
export const wakingChats = (wakes: Pick<ChatWakes, 'of' | 'sessions'>, now: number): string[] =>
  wakes.sessions().filter((session) => {
    const wake = wakes.of(session)
    const events = wake?.events && { ...wake.events, items: wake.events.items.filter(({ until }) => until > now) }
    return listens(wake && { ...wake, events })
  })

/**
 * Ob ein beendeter Chat mit der nächsten Nachricht weitergeht: jeder im Gesprächsbaum, der einer Idee, jeder, den Minimap
 * weckt (remote-control/124, 138, 139), jeder, dessen Lauf abriss (remote-control/55), und jeder, bei dem offen ist, ob sein
 * letzter Auftrag ankam (remote-control/244). Den hat niemand beendet; ohne das verschwände er vom Handy. Ein Chat, dessen
 * Agent eine Frage stellte, kommt in `directory.ts` dazu (431).
 */
export const goesOn = (
  { entry, snapshot }: Pick<NativeItem, 'entry' | 'snapshot'>,
  wakes: Pick<RemoteSources['wakes'], 'of'>
): boolean =>
  !!entry.idea ||
  !!entry.branch ||
  originsOf(entry).length > 0 ||
  !!entry.main ||
  listens(wakes.of(snapshot.sessionId)) ||
  (snapshot.phase === 'ended' &&
    (snapshot.lastRun?.result.kind === 'unknown' || entry.conversation.history.at(-1)?.events.length === 0))

export type GoesOn = (item: NativeItem) => boolean
