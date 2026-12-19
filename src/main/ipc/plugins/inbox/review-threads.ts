/**
 * Die Inbox bietet dem Workflow die Gespräche der Prüfung an (Fähigkeit `review-threads`, Haupt, erweiterungen/27):
 * Wurzel des Ordners über den Koordinator, Verknüpfungen der Tickets mit ihren Chats und die Nachrichten eines Chats
 * aus ihrem Lesemodell. Ihre Nachrichten passen auf das Modell des Workflows (`ReviewMessage`) und gehen unverändert
 * hinaus, damit eine gespeicherte Rückgabe dieselben Felder behält wie vorher.
 */
import type { ImplOf } from '../../../../shared/capabilities'
import { reviewLinks, type InboxCoordinator, type InboxReadModel } from '../../../agent-inbox'
import type { AppData } from '../../../ports/app-data'

interface Parts {
  /** Ohne Koordinator führt die Inbox keine Gespräche: `root` antwortet `none`. */
  coordinator?: Pick<InboxCoordinator, 'reviewRoot'> | undefined
  model: Pick<InboxReadModel, 'current'>
  data?: AppData | undefined
}

/** Lesen braucht keine Warteschlange; Senden und Verwerfen haben ihre eigene (`../../routes/inbox-review.ts`). */
const direct = <T>(_key: string, run: () => Promise<T>): Promise<T> => run()

export function inboxReviewThreads({ coordinator, model, data }: Parts): ImplOf<'review-threads', 'main'> {
  return {
    async root({ context }) {
      if (!coordinator) return { reason: 'none' }
      const resolved = await coordinator.reviewRoot(context).catch(() => undefined)
      if (!resolved || !('value' in resolved)) return { reason: 'unresolved' }
      return { value: { root: resolved.value.root, id: resolved.value.id } }
    },
    async links({ id }) {
      const all = data && reviewLinks(data, id, direct).all()
      if (!all) return { reason: 'unavailable' }
      return { value: [...all].map(([path, { last: _last, ...link }]) => ({ path, link })) }
    },
    async messages({ root, chatId }) {
      return { value: model.current(root)?.threads.find((thread) => thread.id === chatId)?.messages ?? null }
    }
  }
}
