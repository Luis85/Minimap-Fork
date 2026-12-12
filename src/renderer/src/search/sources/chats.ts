/**
 * Die Quelle „Chats“ (suche/03, Q12): die Chats der Agent Inbox des offenen
 * Ordners in der Folge der Inbox, auch archivierte; diese stehen hinten und sind
 * gekennzeichnet. Rechts die Agenten im Chat.
 */
import type { AgentProfile } from '../../../../shared/agent-inbox/model'
import type { Messages } from '../../../../shared/i18n'
import { INBOX_OWNER, nameOf, type InboxThread } from '../../agent-inbox/threads'
import type { SearchSource } from '../app-search'
import { rankedHits } from './ranked'

export interface ChatSearchData {
  messages: Messages
  /** In der Folge der Inbox, der jüngste zuerst. */
  threads: readonly Pick<InboxThread, 'id' | 'title' | 'participants' | 'lifecycle'>[]
  profiles: readonly AgentProfile[]
}

export interface ChatSourceInput {
  read(): ChatSearchData
  /** Wie ein Klick: der Chat in der Inbox. */
  open(threadId: string): void
}

export function chatSource(input: ChatSourceInput): SearchSource {
  return {
    id: 'chats',
    search(query) {
      const { messages, threads, profiles } = input.read()
      return rankedHits(
        threads,
        ({ title }) => title,
        query,
        ({ id, participants, lifecycle }, parts) => {
          const agents = participants.filter((one) => one !== INBOX_OWNER)
          const archived = lifecycle === 'archived'
          return {
            id,
            source: 'chats',
            parts,
            icon: 'chat',
            context: agents.map((one) => nameOf(one, profiles, messages.inbox.owner)).join(', '),
            ...(archived && { status: { word: messages.inbox.states.archived, tone: 'status-ended' }, faded: true })
          }
        }
      )
    },
    open: (hit) => input.open(hit.id)
  }
}
