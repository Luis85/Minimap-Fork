/**
 * Was für die Chats am Server anders ist (`minimap serve --remote`); in der App ruft das niemand. Solange er sie freigibt,
 * ruht ein gespeichertes „Alles erlauben“ (remote-control/138). Endet die Freigabe, stehen sie ohne Handy und ohne Fenster
 * da (151): Was offen ist und was sie danach noch fragen, lehnt Minimap ab (`native-answers.ts`), damit ihr Auftrag endet.
 */
import type { AbsolutePath } from '../../shared/brands'
import type { NativeConversation } from './native-conversation'

/** `open`: die geladenen Chats. */
export function unattendedChats(open: () => Iterable<NativeConversation>) {
  /** Kann in diesem Projekt noch jemand antworten? Ohne Angabe immer. */
  let attended: ((root: AbsolutePath) => boolean) | undefined
  let withheld = false
  function follow(item: NativeConversation): NativeConversation {
    if (withheld) item.withhold()
    if (attended) item.unattend(() => attended?.(item.entry.environment) === false)
    return item
  }
  return {
    /** Gilt auch für einen Chat, der erst danach entsteht. */
    follow,
    commands: {
      /** Ab jetzt ruht „Alles erlauben“, bis es jemand neu wählt. */
      withholdAllowances(): void {
        withheld = true
        for (const item of open()) item.withhold()
      },
      /** Ab jetzt antwortet nur noch, wo `asked` es sagt; alles andere lehnt Minimap ab (remote-control/151). */
      leaveUnattended(asked: (root: AbsolutePath) => boolean): void {
        attended = asked
        for (const item of open()) follow(item)
      }
    }
  }
}
