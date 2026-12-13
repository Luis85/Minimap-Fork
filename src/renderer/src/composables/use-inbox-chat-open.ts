import { nextTick, watch, type Ref } from 'vue'
import type { ListRow } from '../agent-inbox/lists'
import { useInboxStore } from '../stores/inbox'
import { useInboxChatOpenStore } from '../stores/inbox-chat-open'
import { useInboxViewStore } from '../stores/inbox-view'

interface Conversation {
  focusMessage(id: string): Promise<void>
}

/**
 * Ein Chat von außerhalb, etwa aus der Suche (suche/03, suche/08): die Nachrichten der Inbox mit dem
 * Chat, wahlweise an einer Nachricht. Filter, Suche und Label der Inbox weichen nur, wenn sie den
 * Chat verbergen; steht er in der Liste, wird seine Zeile gewählt. Fehlt der Chat in der geladenen
 * Inbox (inzwischen gelöscht), verfällt die Bitte; sonst griffe sie später.
 */
export function useInboxChatOpen(
  ready: Ref<boolean>,
  visible: Ref<readonly ListRow[]>,
  conversation: Ref<Conversation | null>
): void {
  const inbox = useInboxStore()
  const memory = useInboxViewStore()
  const chatOpen = useInboxChatOpenStore()
  watch(
    [ready, () => chatOpen.request, () => inbox.rows],
    async ([loaded, request, rows]) => {
      if (!loaded || !request) return
      chatOpen.settle(request)
      const row = rows.find(({ thread }) => thread.id === request.threadId)
      if (!row) return
      const listed = visible.value.find(({ thread }) => thread.id === row.thread.id)
      const archived = row.thread.lifecycle === 'archived'
      const current = memory.preferences.filter
      const hidden = archived ? current !== 'archive' : current === 'archive'
      memory.configure({
        tab: 'messages',
        ...(!listed && {
          ...(hidden && { filter: archived ? 'archive' : 'all' }),
          label: undefined,
          search: ''
        }),
        selected: row.thread.id,
        action: listed && listed.key !== row.thread.id ? listed.key : null,
        conversation: true,
        details: false
      })
      if (request.messageId === undefined) return
      await nextTick()
      await conversation.value?.focusMessage(request.messageId)
    },
    { immediate: true }
  )
}
