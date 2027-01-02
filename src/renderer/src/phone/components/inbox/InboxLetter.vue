<script setup lang="ts">
/** Eine Nachricht der Unterhaltung: von wem und wann, der Text, und was ein Agent dazu wissen will. */
import type { RemoteInboxChat } from '../../../../../shared/remote/inbox'
import { useRemoteText } from '../../composables/use-remote-text'
import AgentPortrait from '../agent-chats/AgentPortrait.vue'
import CopyAnswer from '../chat/CopyAnswer.vue'
import MessageText from '../chat/MessageText.vue'
import AgeWord from '../ui/AgeWord.vue'
import InboxAsked from './InboxAsked.vue'

defineProps<{
  message: RemoteInboxChat['messages'][number]
  /** Sie ist als Nächstes dran, und dieses Gerät darf antworten: Ihre Möglichkeiten stehen zur Wahl. */
  bubbles?: boolean
  compact?: boolean
  sender?: string | undefined
  avatar?: string | undefined
  answers: boolean
  locked: boolean
}>()
/** Die gewählte Möglichkeit: ihre Stelle, leer ohne. */
const option = defineModel<string>('option', { required: true })
const t = useRemoteText()
</script>

<template>
  <article :class="bubbles ? 'flex min-w-0 items-start gap-2' : 'contents'">
    <AgentPortrait
      v-if="bubbles && message.from"
      class="mt-1"
      :name="message.from"
      :avatar="avatar"
      :address="sender ?? message.from"
      small
    />
    <div
      class="min-w-0"
      :class="
        !bubbles
          ? 'rounded-xl border border-default bg-elevated px-4 pt-1 pb-3'
          : message.from
            ? 'relative mr-3 rounded-2xl rounded-tl-sm bg-elevated px-3 py-2 before:absolute before:top-0 before:-left-1.5 before:border-4 before:border-transparent before:border-t-elevated before:border-r-elevated'
            : 'ml-auto max-w-11/12 rounded-2xl rounded-tr-sm bg-primary/10 px-3 py-2'
      "
    >
      <div class="flex flex-wrap items-center gap-x-2.5 text-sm text-muted" :class="compact ? 'mb-1' : 'min-h-11'">
        <h2 class="m-0 min-w-0 truncate text-sm font-semibold" :class="{ 'text-primary': bubbles && message.from }">
          {{ message.from ?? t.you }}
        </h2>
        <AgeWord class="flex-none" :ms="message.agoMs" />
        <CopyAnswer v-if="!compact" class="-mr-2 ml-auto" :text="message.body" bare />
      </div>
      <MessageText v-if="message.from" :text="message.body" />
      <p v-else class="m-0 leading-relaxed wrap-anywhere whitespace-pre-wrap">{{ message.body }}</p>
      <p v-if="message.cut" class="m-0 mt-1 text-sm text-muted">{{ t.inbox.cut }}</p>
      <InboxAsked v-if="message.asks" v-model="option" :asks="message.asks" :answers="answers" :locked="locked" />
    </div>
  </article>
</template>
