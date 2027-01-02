import type { NativeSessions } from '@src/main/sessions'

/** Chats für Teile, die nur wissen wollen, ob einer noch besteht: Jeder besteht, keiner wird gelöscht. */
export const livingSessions: Pick<NativeSessions, 'holds' | 'isDeleted' | 'onDeleted'> = {
  holds: () => true,
  isDeleted: () => false,
  onDeleted: () => ({ dispose: () => undefined })
}
