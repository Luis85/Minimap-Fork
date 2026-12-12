<script setup lang="ts">
/**
 * Die Zeile über der Liste zum letzten Auftrag des Prototyps (design-studio/17,
 * Q10, N5, Clickdummy C07, C12): ID, Zustand als Wort und was jetzt geht.
 * „Wartet“ hervorgehoben mit „Zurückhalten“; „Zurückgehalten“ mit „Verwerfen“
 * und „Senden“; an einer beendeten Session „Verwerfen“ und „Fortsetzen und senden“.
 * Die ID klappt das Auftragsdetail auf (design-studio/18): je Rückmeldung die
 * gesendete Revision aus der eingefrorenen Kopie und ein Link zur aktuellen.
 * An einem gesendeten Auftrag die Zeile „Prüftab“ (design-studio/20).
 */
import { computed, ref } from 'vue'
import { useMessages } from '../../composables/use-i18n'
import type { StripAction } from '../../studio/handoffs'
import { useStudioHandoffsStore } from '../../stores/studio-handoffs'
import { useStudioNotesStore } from '../../stores/studio-notes'
import StudioCheckLine from './StudioCheckLine.vue'

const store = useStudioHandoffsStore()
const notes = useStudioNotesStore()
const open = ref(false)
const t = useMessages()

const words = computed(() => t.value.studio.handoff)
const strip = computed(() => store.strip)
const word = computed(() => {
  const now = strip.value?.word
  if (!now) return ''
  return now === 'ended' ? words.value.ended : words.value.state[now]
})
/** Wie das Ergebnis zurückkommt, beim Dateiweg mit Grund (design-studio/24, N15). */
const way = computed(() => {
  const via = strip.value?.via
  if (!via) return undefined
  if (via.kind === 'tool') return words.value.way.tool
  return `${words.value.way.file} · ${words.value.fileReasons[via.reason]}`
})
const refusals = computed(() =>
  (strip.value?.refusals ?? []).map((reason) => words.value.refused(words.value.refusals[reason]))
)
const labels = computed<Record<StripAction, string>>(() => ({
  hold: words.value.hold,
  discard: words.value.discard,
  deliver: words.value.send,
  resume: words.value.resumeAndSend
}))

function run(action: StripAction, id: string): void {
  if (action === 'hold') void store.hold(id)
  else if (action === 'discard') void store.discard(id)
  else if (action === 'deliver') void store.deliver(id)
  else void store.resumeAndSend(id)
}
</script>

<template>
  <div v-if="strip" class="handoff-strip" data-handoff-strip>
    <button
      type="button"
      class="text-button mono"
      :aria-expanded="open"
      :aria-label="words.sentItems"
      data-handoff-detail-toggle
      @click="open = !open"
    >
      {{ strip.id }}
    </button>
    <span class="word" :class="{ strong: strip.strong }" data-handoff-state>{{ word }}</span>
    <span class="grow" />
    <button
      v-for="action in strip.actions"
      :key="action"
      type="button"
      class="button"
      :disabled="store.pending"
      :data-handoff-action="action"
      @click="run(action, strip.id)"
    >
      {{ labels[action] }}
    </button>
    <StudioCheckLine v-if="strip.word === 'sent'" />
    <div v-if="open && (store.stripItems || way)" class="detail" data-handoff-detail>
      <span v-if="way" class="word" data-handoff-way>{{ way }}</span>
      <ul v-if="refusals.length" class="refusals" data-handoff-refusals>
        <li v-for="(refusal, index) in refusals" :key="index">{{ refusal }}</li>
      </ul>
      <span v-if="store.stripItems?.missing" class="word">{{ words.missingFile }}</span>
      <div v-for="item in store.stripItems?.items ?? []" :key="item.note" class="item" data-handoff-item>
        <span class="line">
          <span class="mono">{{ item.no }}</span>
          <span>{{ words.sentRevision(item.revision) }}</span>
          <button
            v-if="item.current !== undefined"
            type="button"
            class="text-button action"
            data-handoff-current
            @click="notes.edit(item.note)"
          >
            {{ words.current(item.current) }}
          </button>
        </span>
        <p class="frozen">{{ item.comment }}</p>
      </div>
    </div>
  </div>
</template>

<style scoped>
.handoff-strip {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px 8px;
  padding: 6px 10px;
  font-size: var(--text-s);
  border-bottom: 1px solid var(--line);
}

.mono {
  color: var(--muted);
  font-family: var(--mono);
}

.word {
  color: var(--muted);
}

.word.strong {
  color: var(--text);
  font-weight: 600;
}

.grow {
  flex: 1;
}

.detail {
  display: grid;
  flex-basis: 100%;
  gap: 6px;
}

.item {
  display: grid;
  gap: 2px;
}

.line {
  display: flex;
  flex-wrap: wrap;
  gap: 0 8px;
  color: var(--muted);
}

.frozen {
  margin: 0;
  color: var(--text);
  font-size: var(--text-m);
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}

.action {
  color: var(--accent);
}

.refusals {
  margin: 0;
  padding: 0;
  color: var(--muted);
  list-style: none;
}
</style>
