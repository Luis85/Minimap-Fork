/**
 * Der Ereignisstrom für Chats, die ihr Agent wecken lässt: ohne alles, was aus Minimaps Datenordner kommt
 * (agenten-zugriff/65). Wie bei Dateien (`wake-file.ts`) erfährt ein Agent von dort nichts.
 */
import type { CoreEvent } from '../../shared/contract/events'
import type { WakeFeed } from './sources'

type Feed = Pick<WakeFeed, 'every' | 'since'>

/** `closed` fragt das Dateisystem; die Reihenfolge der Ereignisse bleibt trotzdem. Scheitert die Frage, ist es zu. */
export function openToAgents(feed: Feed, closed: (event: CoreEvent) => Promise<boolean>): Feed {
  const isOpen = (event: CoreEvent): Promise<boolean> =>
    closed(event).then(
      (no) => !no,
      () => false
    )
  return {
    every(handler) {
      let listening = true
      let turn: Promise<void> = Promise.resolve()
      const stop = feed.every((event) => {
        const open = isOpen(event)
        const pass = async (): Promise<void> => {
          if ((await open) && listening) handler(event)
        }
        turn = turn.then(pass, pass)
      })
      return () => {
        listening = false
        stop()
      }
    },
    since: (cursor, keep = () => true) =>
      feed.since(cursor, async (event) => (await keep(event)) && (await isOpen(event)))
  }
}
