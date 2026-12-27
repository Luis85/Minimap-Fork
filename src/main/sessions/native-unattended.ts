/**
 * Chats, denen niemand mehr antworten kann (remote-control/151): Endet die Freigabe am Server, stehen sie ohne Handy und
 * ohne Fenster da. Was offen ist und was sie danach noch fragen, lehnt Minimap ab (`native-answers.ts`), damit ihr
 * Auftrag endet. In der App ruft das niemand.
 */
import type { AbsolutePath } from '../../shared/brands'
import type { NativeConversation } from './native-conversation'

/** `open`: die geladenen Chats. */
export function unattendedChats(open: () => Iterable<NativeConversation>) {
  /** Kann in diesem Projekt noch jemand antworten? Ohne Angabe immer. */
  let attended: ((root: AbsolutePath) => boolean) | undefined
  function follow(item: NativeConversation): NativeConversation {
    if (attended) item.unattend(() => attended?.(item.entry.environment) === false)
    return item
  }
  return {
    /** Gilt auch für einen Chat, der erst danach entsteht. */
    follow,
    leave(asked: (root: AbsolutePath) => boolean): void {
      attended = asked
      for (const item of open()) follow(item)
    }
  }
}
