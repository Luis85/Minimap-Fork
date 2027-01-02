<script setup lang="ts">
/** Der Verlauf einer Unterhaltung: ihre Nachrichten, die offene Frage mit ihren Möglichkeiten, dann die offenen Aufträge. */
import { computed } from 'vue'
import type { InboxContact, InboxOrder } from '../../../../../shared/inbox-view'
import type { RemoteInboxChat } from '../../../../../shared/remote/inbox'
import { useRemoteText } from '../../composables/use-remote-text'
import { openQuestion } from '../../inbox/inbox-reply'
import InboxLetter from './InboxLetter.vue'
import InboxOrders from './InboxOrders.vue'

const props = defineProps<{
  chat: RemoteInboxChat
  resting?: InboxContact[] | undefined
  bubbles?: boolean
  compact?: boolean
  /** Ob dieses Gerät antworten darf. */ allowed: boolean
  /** Ob es eine Pause aufheben darf. */ resumes: boolean
  locked: boolean
}>()
defineEmits<{ order: [order: InboxOrder, action: InboxOrder['actions'][number]]; halt: [on: boolean] }>()
/** Die gewählte Möglichkeit der Frage, die als Nächstes dran ist: ihre Stelle, leer ohne. */
const option = defineModel<string>('option', { required: true })
const t = useRemoteText()
const avatars = computed(
  () => new Map([...(props.resting ?? []), ...props.chat.contacts].map((contact) => [contact.address, contact.avatar]))
)
const next = computed(() => openQuestion(props.chat)?.id)
</script>

<template>
  <div class="grid grid-cols-[minmax(0,1fr)] gap-3 py-4">
    <p v-if="chat.earlier" class="m-0 text-center text-sm text-muted">{{ t.inbox.earlier(chat.earlier) }}</p>
    <InboxLetter
      v-for="message in chat.messages"
      :key="message.id"
      v-model:option="option"
      :message="message"
      :compact="compact"
      :bubbles="bubbles"
      :sender="message.fromAddress ?? chat.row.members?.[chat.row.agents.indexOf(message.from ?? '')]"
      :avatar="message.fromAddress && avatars.get(message.fromAddress)"
      :answers="allowed && message.id === next"
      :locked="locked"
    />
    <InboxOrders
      v-if="chat.orders.length || chat.halt?.paused"
      :orders="chat.orders"
      :halt="chat.halt"
      :allowed="allowed"
      :resumes="resumes"
      :locked="locked"
      @act="(order, action) => $emit('order', order, action)"
      @halt="$emit('halt', $event)"
    />
  </div>
</template>
