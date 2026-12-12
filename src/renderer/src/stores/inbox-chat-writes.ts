import { defineStore } from 'pinia'
import type {
  ChangeChat,
  ChatWriteResult,
  IgnoreChatResult,
  NewChatInput,
  SendChatMessage
} from '../../../shared/agent-inbox/chat-writes'
import { inbox } from '../../../shared/contract/inbox'
import { inboxRequest, inboxWriteRefusals } from '../agent-inbox/ipc'
import { api } from '../app/api'
import { useExplorerStore } from './explorer'

export const useInboxChatWrites = defineStore('inbox-chat-writes', () => {
  const explorer = useExplorerStore()
  return {
    create: (input: NewChatInput): Promise<ChatWriteResult> =>
      inboxRequest(inbox.createChat.input, input, api.inbox.createChat, inboxWriteRefusals),
    send: (input: SendChatMessage): Promise<ChatWriteResult> =>
      inboxRequest(inbox.sendMessage.input, input, api.inbox.sendMessage, inboxWriteRefusals),
    change: (input: ChangeChat): Promise<ChatWriteResult> =>
      inboxRequest(inbox.changeChat.input, input, api.inbox.changeChat, inboxWriteRefusals),
    ignoreOffered: (): Promise<boolean> =>
      inboxRequest(inbox.ignoreOffered.input, undefined, api.inbox.ignoreOffered, { invalid: false, failed: false }),
    ignore: (): Promise<IgnoreChatResult> =>
      inboxRequest(inbox.ignoreChats.input, undefined, api.inbox.ignoreChats, inboxWriteRefusals),
    deliveries: () => api.inbox.deliveries().catch(() => undefined),
    reveal(threadId: string) {
      explorer.showEntry(`.minimap/chats/${threadId}`)
    }
  }
})
