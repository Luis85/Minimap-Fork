/** Welche Chats auf dem Handy nach ihrem Ende stehen bleiben (remote-control/20, 29). */
import type { NativeItem } from './sources'

/** Ob ein beendeter Chat mit der nächsten Nachricht weitergeht: der Hauptchat und der einer Idee. */
export const goesOn = ({ entry }: Pick<NativeItem, 'entry'>): boolean => !!entry.idea || !!entry.main
