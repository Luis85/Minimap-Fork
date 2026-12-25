<script setup lang="ts">
/**
 * Der Verlauf einer Session, ob das Handy darin schreibt oder nur liest: deine Aufträge rechts, die Antworten und
 * aufklappbaren Werkzeuge des Agenten links, am Ende, was gerade läuft, wie es endete oder worauf die Session wartet.
 * Der Rechner schickt nur das Ende; Älteres kommt auf Antippen davor.
 */
import { computed } from 'vue'
import type { RemoteHistory, RemoteView } from '../../../../shared/remote'
import ReadingTools from '../../components/sessions/ReadingTools.vue'
import WaitingCard from '../../components/sessions/WaitingCard.vue'
import { useMessages } from '../../composables/use-i18n'
import { besideRequest, waitingRequest } from '../../sessions/reading'
import { providerShortName } from '../../sessions/session-identity'
import type { Attached } from '../api/sessions'
import { chatRows } from '../chat-rows'
import { useRemoteText } from '../composables/use-remote-text'
import ChatActivity from './ChatActivity.vue'
import ChatMessage from './ChatMessage.vue'

const props = defineProps<{
  view: RemoteView
  /** Fehlt, solange der Rechner keinen Verlauf lesen konnte. */
  history: RemoteHistory | undefined
  loading: boolean
  provider: string
  /** Eine Anfrage steht schon als Karte darunter, mit Knöpfen am unteren Rand. */
  asked: boolean
  /** Dein Text, solange er unterwegs ist. */
  sending: string | undefined
  /** Was mit ihm geht. */
  carried: Attached
}>()
defineEmits<{ earlier: [] }>()
const t = useRemoteText()
const messages = useMessages()
const author = computed(() => providerShortName(props.provider, messages.value.providerSettings) || t.value.agent)
const entries = computed(() => props.history?.entries ?? [])
const request = computed(() => (props.asked ? undefined : waitingRequest(props.view, entries.value)))
const running = computed(() => props.view.status === 'running')
const rows = computed(() =>
  chatRows(
    besideRequest(entries.value, request.value),
    props.history?.from,
    running.value || props.asked || !!request.value
  )
)
const ending = computed(() => {
  const end = props.view.ending
  if (!end || props.sending !== undefined) return undefined
  const words = t.value.ending
  return [words[end.kind], end.reason && words.reason[end.reason]].filter(Boolean).join(' · ')
})
</script>

<template>
  <div class="history">
    <button v-if="history?.from" type="button" class="button earlier" :disabled="loading" @click="$emit('earlier')">
      {{ t.earlier }}
    </button>
    <p v-if="!rows.length && !request && !asked && !running && sending === undefined" class="empty">{{ t.empty }}</p>
    <template v-for="row in rows" :key="row.key">
      <ReadingTools v-if="row.kind === 'tools'" :row="row" />
      <ChatMessage
        v-else-if="row.entry.role === 'user'"
        :text="row.entry.text"
        :images="row.entry.images"
        :files="row.entry.files"
      />
      <ChatMessage v-else :text="row.entry.text" :author="author" :follows="!row.leads" :copyable="row.closes" />
    </template>
    <ChatMessage
      v-if="sending !== undefined"
      :text="sending"
      :images="carried.images.length"
      :files="carried.files.map(({ name }) => name)"
      pending
    />
    <p v-if="ending" class="ending" :class="{ bad: view.ending?.kind !== 'interrupted' }">{{ ending }}</p>
    <ChatActivity v-if="running && sending === undefined" :last="entries.at(-1)" :run-ms="view.runMs" />
    <WaitingCard v-if="request" :request="request" />
  </div>
</template>

<style scoped>
.history {
  --reading-gutter: 0px;

  container-type: inline-size;
}

.earlier {
  display: block;
  margin: 12px auto 0;
}

.ending {
  margin: 14px 0 0;
  color: var(--muted);
  font-size: var(--text-m);
}

.history :deep(.tools) {
  margin-top: 6px;
}

.history :deep(.tools + .message) {
  margin-top: 4px;
}

/* Fingerbreit wie die Knöpfe (`phone.css`), der Pfeil an der Textkante. */
.history :deep(summary.tool) {
  min-height: 44px;
  margin-left: 0;
  box-sizing: border-box;
}
</style>
