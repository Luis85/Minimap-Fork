<script setup lang="ts">
/** Eine Nachricht wie im Chat der App: Antworten als Markdown, deine Aufträge (ohne `author`) rechts im Wortlaut. */
import { onBeforeUnmount, ref } from 'vue'
import { Check, Copy, Image } from '@lucide/vue'
import { useMessages } from '../../composables/use-i18n'
import { copyText } from '../clipboard'
import { useRemoteText } from '../composables/use-remote-text'
import MessageText from './MessageText.vue'

const props = defineProps<{
  text: string
  author?: string | undefined
  /** Eine weitere Antwort desselben Agenten: Der Name ist nur noch vorgelesen. */
  follows?: boolean
  /** Ein fertiges Ergebnis; es lässt sich im Ganzen kopieren. */
  copyable?: boolean
  /** Dein Text ist noch unterwegs. */
  pending?: boolean
  /** So viele Bilder trägt deine Nachricht. */
  images?: number | undefined
}>()
const t = useRemoteText()
const messages = useMessages()
const result = ref<'copied' | 'failed'>()
let timer: ReturnType<typeof setTimeout> | undefined
onBeforeUnmount(() => clearTimeout(timer))
async function copy(): Promise<void> {
  result.value = (await copyText(props.text)) ? 'copied' : 'failed'
  clearTimeout(timer)
  timer = setTimeout(() => (result.value = undefined), 2000)
}
</script>

<template>
  <div class="message" :class="{ own: !author, follows, pending }">
    <h2 class="author" :class="{ 'visually-hidden': !author || follows }">{{ author ?? t.you }}</h2>
    <MessageText v-if="author" :text="text" :copyable="copyable" />
    <p v-else class="text">{{ text }}</p>
    <span v-if="images" class="quiet images"
      ><Image :size="14" aria-hidden="true" />{{ t.images.attached(images) }}</span
    >
    <span v-if="pending" class="quiet sending">{{ t.sending }}</span>
    <button v-if="author && copyable" type="button" class="button quiet copy" @click="copy">
      <Check v-if="result === 'copied'" :size="16" aria-hidden="true" /><Copy v-else :size="16" aria-hidden="true" />
      {{ result ? messages.codeBlocks[result] : t.copyAnswer }}
    </button>
    <span v-if="author && copyable" class="visually-hidden" role="status">{{
      result && messages.codeBlocks[result]
    }}</span>
  </div>
</template>

<style scoped>
.message {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 4px;
  margin-top: 22px;
}

.message.follows {
  margin-top: 10px;
}

.message .author {
  margin: 0;
  color: var(--muted);
  font-size: var(--text-s);
  font-weight: 650;
}

.own .text {
  justify-self: end;
  min-width: 0;
  font-size: var(--text-reader);
  line-height: 1.6;
  overflow-wrap: anywhere;
  box-sizing: border-box;
  max-width: 86%;
  margin: 0;
  padding: 8px 12px;
  background: var(--surface);
  border: 1px solid var(--line-strong);
  border-radius: var(--radius-m);
  white-space: pre-wrap;
}

.images {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  justify-self: end;
  font-size: var(--text-s);
}

.sending {
  justify-self: end;
  font-size: var(--text-s);
}

/* Fingerbreit, aber ohne die Lücke zur nächsten Nachricht zu vergrößern. */
.copy {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  justify-self: start;
  margin: -4px 0 -14px -8px;
  padding: 0 8px;
  font-size: var(--text-s);
}
</style>
