<script setup lang="ts">
/**
 * Der Inhalt einer Zeile der Suche (suche/02, Q7): Symbol, Titel mit
 * Hervorhebung, ein Wort zum Stand, rechts der Kontext oder das Kürzel. Eine
 * Fundstelle im Reiter „Text“ (suche/06): Zeilennummer und Ausschnitt; bei
 * einem Chat (suche/08) die Nummer der Nachricht. Unter einer gekürzten Gruppe
 * „Alle …“, das in ihren Reiter wechselt.
 */
import { computed } from 'vue'
import type { SearchHit } from '../../search/app-search'
import AppIcon from '../ui/AppIcon.vue'
import FileGlyph from '../explorer/FileGlyph.vue'
import MarkedText from './MarkedText.vue'
import { useMessages } from '../../composables/use-i18n'

const props = defineProps<{ hit: SearchHit }>()
/** Die Nummer eines Tickets vor dem Titel, mit Abstand; sonst leer. */
const numberParts = computed(() => (props.hit.number ? [props.hit.number, { text: ' ', match: false }] : []))
const t = useMessages()

/** Für Screenreader: Zeile einer Datei oder Nummer der Nachricht eines Chats. */
const lineLabel = computed(() => {
  const { line, source } = props.hit
  if (line === undefined) return ''
  return source === 'chat-text' ? t.value.search.textMessage(line) : t.value.search.textLine(line)
})
const fileGlyph = computed(() => (props.hit.glyph && 'file' in props.hit.glyph ? props.hit.glyph.file : undefined))
const dot = computed(() => (props.hit.glyph && 'dot' in props.hit.glyph ? props.hit.glyph.dot : undefined))
</script>

<template>
  <template v-if="hit.more">
    <span class="search-glyph"><AppIcon :name="hit.icon" /></span>
    <span class="label">{{ t.search.more(t.search.tabs[hit.more]) }}</span>
  </template>
  <template v-else-if="hit.line !== undefined">
    <!-- Für Screenreader das Wort, zu sehen nur die Zahl: getrennt, damit `.line-number` nur die Zahl enthält. -->
    <span class="visually-hidden">{{ lineLabel }}</span>
    <span class="line-number" aria-hidden="true">{{ hit.line }}</span>
    <MarkedText class="snippet" :parts="hit.parts" />
  </template>
  <template v-else>
    <span class="search-glyph">
      <FileGlyph v-if="fileGlyph" :name="fileGlyph" />
      <span v-else-if="dot" class="status-dot" :class="dot" aria-hidden="true" />
      <AppIcon v-else :name="hit.icon" />
    </span>
    <span class="label">
      <span class="name"><MarkedText class="number" :parts="numberParts" /><MarkedText :parts="hit.parts" /></span>
      <span v-if="hit.status" class="state status-word" :class="hit.status.tone">{{ hit.status.word }}</span>
    </span>
    <kbd v-if="hit.keys" class="key-hint">{{ hit.keys }}</kbd>
    <bdi v-else-if="hit.context" class="context">{{ hit.context }}</bdi>
  </template>
</template>

<style scoped>
.label {
  display: flex;
  flex: 1;
  align-items: baseline;
  gap: 8px;
  min-width: 0;
}

.name {
  overflow: hidden;
  text-overflow: ellipsis;
}

/* Die Nummer eines Tickets wie auf dem Board (`.ticket-id`): schmal und zurückgenommen. */
.number {
  color: var(--muted);
  font-family: var(--mono);
}

.state {
  flex: none;
  font-size: var(--text-s);
}

.context {
  flex: none;
  max-width: 40%;
  margin-inline-start: auto;
  overflow: hidden;
  text-overflow: ellipsis;
  color: var(--muted);
  font-size: var(--text-s);
}

.key-hint {
  flex: none;
  margin-inline-start: auto;
}

.line-number {
  flex: none;
  width: 40px;
  color: var(--hidden);
  font: var(--text-s) / 1.5 var(--mono);
  text-align: right;
}

.snippet {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  font: var(--text-m) / 1.5 var(--mono);
}
</style>
