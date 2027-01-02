<script setup lang="ts">
/** Eine Zeile des Verlaufs: Werkzeuge, ein Wecken, deine Nachricht oder eine Antwort samt allem, was mit ihr noch geht. */
import type { RemotePageRow } from '../../../../../shared/remote/page-row'
import ReadingTools from '../../../components/sessions/ReadingTools.vue'
import { useMessages } from '../../../composables/use-i18n'
import type { chatRows } from '../../chat/chat-rows'
import type { Spot } from '../../composables/use-branches'
import BranchOff from './BranchOff.vue'
import ChatMessage from './ChatMessage.vue'
import PageMark from './PageMark.vue'
import VerdictButtons from './VerdictButtons.vue'
import WakeLine from './WakeLine.vue'

defineProps<{
  row: ReturnType<typeof chatRows>[number]
  /** Wie der Agent heißt. */
  author: string
  /** Der Chat und der Auftrag, unter denen der Rechner die Bilder deiner Nachricht zeigen kann. */
  sent: { session: string; turn: string } | undefined
  /** Der Agent schreibt noch daran. */
  grows: boolean
  /** Der Auftrag, ab dem sich hier abzweigen lässt, und der gerade gewählte; ohne geht es nicht. */
  splits: { turn: string | undefined; chosen: string | undefined } | undefined
  /** Was der Auftrag anlegte und sich hier öffnen lässt. */
  pages: readonly RemotePageRow[] | undefined
  /** Darunter stehen die Daumen. */
  judged: boolean
  locked: boolean
}>()
defineEmits<{ spot: [spot: Spot]; judge: [text: string] }>()
const messages = useMessages()
</script>

<template>
  <ReadingTools v-if="row.kind === 'tools'" :row="row" />
  <template v-else-if="row.entry.woken">
    <WakeLine :woken="row.entry.woken" :text="row.entry.text" />
    <p v-if="row.entry.role === 'user' && row.entry.contextOmitted" class="wake-status" role="status">
      {{ messages.nativeChat.contextOmitted }}
    </p>
  </template>
  <ChatMessage
    v-else-if="row.entry.role === 'user'"
    :text="row.entry.text"
    :at="row.entry.at"
    :images="row.entry.images"
    :sent="sent"
    :files="row.entry.files"
    :mentions="row.entry.mentions"
    :context-omitted="row.entry.contextOmitted"
    :place="row.key"
    recorded
  />
  <ChatMessage
    v-else
    :text="row.entry.text"
    :at="row.entry.at"
    :place="row.key"
    :author="author"
    :follows="!row.leads"
    :grows="grows"
    :closes="row.closes"
  >
    <BranchOff
      v-if="splits"
      :turn="splits.turn"
      :text="row.entry.text"
      :chosen="splits.chosen"
      @pick="$emit('spot', $event)"
    />
    <PageMark v-if="pages" :pages="pages" :place="row.key" />
    <VerdictButtons v-if="judged" :locked="locked" @judge="$emit('judge', $event)" />
  </ChatMessage>
</template>

<style scoped>
.wake-status {
  margin: 0;
  font-size: var(--text-reader);
  line-height: 1.5;
  user-select: none;
}
</style>
