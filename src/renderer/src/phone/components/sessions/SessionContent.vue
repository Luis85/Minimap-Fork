<script setup lang="ts">
/** Was es in einer Session zu lesen gibt: den Bildschirm ihres Terminals oder den Verlauf. */
import type { RemoteHistory, RemoteRow, RemoteView, RemoteQueued } from '../../../../../shared/remote'
import type { Message } from '../../api/sessions'
import type { ChatPlace, Spot } from '../../composables/use-branches'
import type { Verdict } from '../../composables/use-session'
import ChatHistory from '../chat/ChatHistory.vue'
import LoadingState from '../ui/LoadingState.vue'
import TerminalScreen from './TerminalScreen.vue'

defineProps<{
  /** Fehlt, bis die Session geladen ist. */
  view: RemoteView | undefined
  /** Der Rechner antwortete, aber nicht mit einem Stand. */
  failed: boolean
  history: RemoteHistory | undefined
  /** Älteres ist unterwegs. */
  loading: boolean
  provider: RemoteRow['provider']
  /** Eine Anfrage steht darunter. */
  asked: boolean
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
  'go-on': []
  judge: [verdict: Verdict]
}>()
</script>

<template>
  <LoadingState v-if="!view" :failed="failed" @retry="$emit('retry')" />
  <TerminalScreen v-else-if="view.terminal" :frame="view.terminal" />
  <ChatHistory
    v-else
    :view="view"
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
    @go-on="$emit('go-on')"
    @earlier="$emit('earlier')"
    @open="$emit('open', $event)"
    @spot="$emit('spot', $event)"
  />
</template>
