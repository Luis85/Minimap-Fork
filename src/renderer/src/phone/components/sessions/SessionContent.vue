<script setup lang="ts">
/** Was es in einer Session zu lesen gibt: den Bildschirm ihres Terminals oder den Verlauf. */
import type {
  RemoteHistory,
  RemoteLapsed,
  RemoteQueued,
  RemoteRequest,
  RemoteRow,
  RemoteView
} from '../../../../../shared/remote'
import type { Message } from '../../api/sessions'
import type { ChatPlace, Spot } from '../../composables/use-branches'
import { useRemoteText } from '../../composables/use-remote-text'
import ChatHistory from '../chat/ChatHistory.vue'
import LoadingState from '../ui/LoadingState.vue'
import TerminalScreen from './TerminalScreen.vue'

defineProps<{
  /** Fehlt, bis die Session geladen ist. */
  view: RemoteView | undefined
  /** Die Kennung der Session. */
  session: string
  /** Der Rechner antwortete, aber nicht mit einem Stand. */
  failed: boolean
  history: RemoteHistory | undefined
  /** Älteres ist unterwegs. */
  loading: boolean
  provider: RemoteRow['provider']
  /** Die offene Anfrage. */
  asked: RemoteRequest | undefined
  /** Die eigene Nachricht, solange sie unterwegs ist. */
  sending: Message | undefined
  /** Sie steht im Verlauf, ihr Auftrag hat aber noch nicht begonnen. */
  awaited: boolean
  tree: ChatPlace
  locked: boolean
  /** Die letzte Antwort lässt sich mit einem Daumen beantworten. */
  judges: boolean
}>()
defineEmits<{
  earlier: []
  retry: []
  open: [row: RemoteRow]
  spot: [spot: Spot]
  withdraw: [message: RemoteQueued['messages'][number]]
  resend: [message: RemoteLapsed]
  judge: [text: string]
}>()
const t = useRemoteText()
</script>

<template>
  <LoadingState v-if="!view" :text="t.waits.messages" form="chat" :failed="failed" @retry="$emit('retry')" />
  <TerminalScreen v-else-if="view.terminal" :frame="view.terminal" />
  <ChatHistory
    v-else
    :view="view"
    :session="session"
    :history="history"
    :loading="loading"
    :provider="provider"
    :asked="asked"
    :sending="sending"
    :awaited="awaited"
    :tree="tree"
    :locked="locked"
    :judges="judges"
    @judge="$emit('judge', $event)"
    @withdraw="$emit('withdraw', $event)"
    @resend="$emit('resend', $event)"
    @earlier="$emit('earlier')"
    @open="$emit('open', $event)"
    @spot="$emit('spot', $event)"
  />
</template>
