<script setup lang="ts">
/**
 * Worum es in einer Anfrage geht: Befehl, Pfade oder Eingabe Zeichen für Zeichen, eine Aufgabe als Text und eine Frage
 * nach mehreren Zielen als Satz mit einer Zeile je Ziel (remote-control/536).
 */
import { computed } from 'vue'
import type { openRequests } from '../../../../shared/sessions/native-session'
import FoldedLines from '../ui/FoldedLines.vue'

const props = defineProps<{
  request: ReturnType<typeof openRequests>[number]
  /** Ihre Aufgabe ist Text, kein Code. */
  prose: boolean
}>()
const parts = computed(() => {
  const { subject } = props.request
  const at = subject.indexOf('\n')
  return at < 0 ? { first: subject, rest: '' } : { first: subject.slice(0, at), rest: subject.slice(at + 1) }
})
const listed = computed(() => props.request.kind === 'links' || props.request.kind === 'events')
// Ein Werkzeug der Schleife (ollama-integration/10): `subject` ist „Name\n{JSON}“; Name als Überschrift, Eingabe als Code.
const tool = computed(() => (props.request.kind === 'tool' ? (props.request.tool ?? parts.value.first) : undefined))
const text = computed(() => (tool.value === undefined ? props.request.subject : parts.value.rest || '{}'))
</script>

<template>
  <div v-if="listed" class="listed" tabindex="0">
    <p>{{ parts.first }}</p>
    <FoldedLines v-if="parts.rest" :text="parts.rest" />
  </div>
  <template v-else>
    <code v-if="tool !== undefined" class="tool-name">{{ tool }}</code>
    <pre :class="{ task: prose }" tabindex="0">{{ text }}</pre>
  </template>
</template>

<style scoped>
.tool-name,
pre {
  font: var(--text-m)/1.5 var(--mono);
  white-space: pre-wrap;
  overflow-wrap: anywhere;
  user-select: text;
}

.tool-name {
  font-weight: 600;
}

pre {
  margin: 0;
  max-height: 12em;
  overflow: auto;
}

pre.task {
  font: inherit;
}

.listed {
  max-height: 24em;
  overflow: auto;
  user-select: text;
}

.listed p {
  margin: 0;
}
</style>
