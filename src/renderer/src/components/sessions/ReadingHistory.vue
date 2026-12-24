<script setup lang="ts">
/**
 * Der Verlauf in der Leseansicht: Nachrichten und Werkzeuge, solange er lädt oder scheitert die Meldung dazu, und der
 * Sprung ans Ende, wenn man weiter oben liest.
 */
import { computed, ref } from 'vue'
import type { SessionId } from '../../../../shared/brands'
import { api } from '../../app/api'
import { useMessages } from '../../composables/use-i18n'
import { useReadingHistory } from '../../composables/use-reading-history'
import { groupHistory, isAtEnd } from '../../sessions/reading'
import AppIcon from '../ui/AppIcon.vue'
import ErrorDetails from '../ui/ErrorDetails.vue'
import LoadingNotice from '../ui/LoadingNotice.vue'
import ReadingRow from './ReadingRow.vue'

const props = defineProps<{
  sessionId: SessionId
  /** Wann die Session zuletzt aktiv war: Ändert es sich, lädt der Verlauf neu. */
  activity?: number | undefined
}>()

const t = useMessages()
const scroller = ref<HTMLElement>()
const { history, failure, rendered } = useReadingHistory(
  { id: () => props.sessionId, activity: () => props.activity },
  scroller,
  { history: (id) => api.sessions.history(id) }
)
// Folgt der Leser dem Ende? Sonst bietet die Ansicht den Sprung dorthin an.
const atEnd = ref(true)
const onScroll = (): void => {
  if (scroller.value) atEnd.value = isAtEnd(scroller.value)
}
const toEnd = (): void => scroller.value?.scrollTo({ top: scroller.value.scrollHeight })

/** Nach einem Fehler steht nur die Meldung da, nicht der Verlauf von davor. */
const shownRows = computed(() => (failure.value ? [] : groupHistory(history.value ?? [])))
</script>

<template>
  <div class="chat-frame">
    <div ref="scroller" class="chat" tabindex="0" :aria-label="t.files.reading.history" @scroll.passive="onScroll">
      <div v-if="failure" class="notice">
        <p>{{ t.files.reading.loadFailed(failure.text) }}</p>
        <ErrorDetails :error="failure" />
      </div>
      <LoadingNotice v-else-if="!history" class="notice" :label="t.files.reading.loading" />
      <p v-else-if="!history.length" class="notice">{{ t.files.reading.empty }}</p>
      <ReadingRow v-for="row in shownRows" :key="row.key" :row="row" :rendered="rendered" />
    </div>
    <button v-if="!atEnd && history?.length" type="button" class="button to-end" @click="toEnd">
      <AppIcon name="down" />{{ t.files.reading.toEnd }}
    </button>
  </div>
</template>

<style scoped>
.chat-frame {
  position: relative;
  display: flex;
  flex: 1;
  flex-direction: column;
  min-height: 0;
}

.to-end {
  position: absolute;
  right: var(--reading-inline);
  bottom: 12px;
}

/* Die volle Breite: Tabellen und Code nutzen sie, Fließtext hält seine Zeilenlänge. */
.chat {
  /* Die Stelle hält `keepingPlace`; Chromium soll nicht zusätzlich verschieben. */
  overflow-anchor: none;
  display: flex;
  flex: 1;
  flex-direction: column;
  min-height: 0;
  padding: 8px var(--reading-inline) 32px;
  overflow: auto;
  container-type: inline-size;
}

.notice {
  flex: none;
  margin: 0;
  overflow-wrap: anywhere;
  padding-top: 8px;
  color: var(--muted);
}
</style>
