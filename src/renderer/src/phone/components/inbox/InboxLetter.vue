<script setup lang="ts">
/** Eine Nachricht der Unterhaltung als Karte: von wem und wann, der Text, und was ein Agent dazu wissen will. */
import type { RemoteInboxChat } from '../../../../../shared/remote/inbox'
import { useRemoteText } from '../../composables/use-remote-text'
import CopyAnswer from '../chat/CopyAnswer.vue'
import MessageText from '../chat/MessageText.vue'
import AgeWord from '../ui/AgeWord.vue'
import InboxAsked from './InboxAsked.vue'

defineProps<{
  message: RemoteInboxChat['messages'][number]
  /** Sie ist als Nächstes dran, und dieses Gerät darf antworten: Ihre Möglichkeiten stehen zur Wahl. */
  answers: boolean
  locked: boolean
}>()
/** Die gewählte Möglichkeit: ihre Stelle, leer ohne. */
const option = defineModel<string>('option', { required: true })
const t = useRemoteText()
</script>

<template>
  <article class="min-w-0 rounded-xl border border-default bg-elevated px-4 pt-1 pb-3">
    <div class="flex min-h-11 items-center gap-x-2.5 text-sm text-muted">
      <h2 class="m-0 min-w-0 truncate text-sm font-semibold">{{ message.from ?? t.you }}</h2>
      <AgeWord class="flex-none" :ms="message.agoMs" />
      <CopyAnswer class="-mr-2 ml-auto" :text="message.body" bare />
    </div>
    <MessageText v-if="message.from" :text="message.body" />
    <p v-else class="m-0 leading-relaxed wrap-anywhere whitespace-pre-wrap">{{ message.body }}</p>
    <p v-if="message.cut" class="m-0 mt-1 text-sm text-muted">{{ t.inbox.cut }}</p>
    <InboxAsked v-if="message.asks" v-model="option" :asks="message.asks" :answers="answers" :locked="locked" />
  </article>
</template>
