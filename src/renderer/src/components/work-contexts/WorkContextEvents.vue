<script setup lang="ts">
/**
 * Technische Ereignisse eines Arbeitsstands im Editor (M15, Ticket 62; Clickdummy Weg 10). Oben der
 * Abschlussvorschlag mit Anlass und offenen Bezügen: Nur „Abschließen“ ändert den Zustand, „Später“
 * und „Weiterarbeiten“ fragen erst bei einem neuen Anlass wieder. Darunter das Vorgemerkte aus Pause
 * oder Abschluss mit „Ohne Übernahme“ und „Übernehmen und fortsetzen“, dann die erfassten Fakten mit
 * ihrer Wirkung als Wort und „Arbeitsstand aktualisieren“, das keinen Modellaufruf startet.
 */
import { computed, watch } from 'vue'
import { useMessages } from '../../composables/use-i18n'
import { useWorkContextEventsStore } from '../../stores/work-context-events'
import { useWorkContextLifecycleStore } from '../../stores/work-context-lifecycle'
import { closingCause, heldCount, type ClosingDecision, type FactKind } from '../../../../shared/work-contexts/events'
import type { WorkContext } from '../../../../shared/work-contexts/model'

const props = defineProps<{ context: WorkContext }>()

/** Wie viele der jüngsten Fakten die Liste zeigt. */
const SHOWN = 8
const CLOSING_ANSWERS: readonly ClosingDecision[] = ['later', 'continue', 'complete']

const t = useMessages()
const words = computed(() => t.value.workContextEvents)
const store = useWorkContextEventsStore()
const lifecycle = useWorkContextLifecycleStore()

watch(
  () => props.context.id,
  (id) => void store.load(id),
  { immediate: true }
)

const state = computed(() => props.context.state ?? 'active')
const known = computed(() => store.facts[props.context.id])
const facts = computed(() => known.value?.facts ?? [])
const cause = computed(() => (known.value ? closingCause(state.value, known.value) : undefined))
const held = computed(() => (state.value === 'archived' ? 0 : heldCount(facts.value)))
const recent = computed(() => facts.value.slice(-SHOWN).reverse())
const openTasks = computed(
  () => props.context.entries.filter((entry) => entry.section === 'open-tasks' && entry.text.trim()).length
)
const openLinks = computed(() =>
  (lifecycle.links[props.context.id] ?? []).filter((link) => link.kind !== 'file').map((link) => link.ref)
)
const causeWord = (kind: FactKind): string =>
  kind === 'merge' || kind === 'feature-done' ? words.value.closing.causes[kind] : words.value.kinds[kind]
</script>

<template>
  <section class="events" :aria-labelledby="`${context.id}-events`">
    <div v-if="cause" class="closing" role="group" :aria-label="words.closing.title">
      <p class="line">
        <strong>{{ words.closing.title }}</strong>
        <span role="status"
          >{{ causeWord(cause.kind) }}<template v-if="cause.subject"> · {{ cause.subject }}</template></span
        >
      </p>
      <p v-if="openTasks || openLinks.length" class="line">
        <span v-if="openTasks">{{ words.closing.openTasks(openTasks) }}</span>
        <span v-if="openLinks.length">{{ words.closing.openLinks }} · {{ openLinks.join(' · ') }}</span>
      </p>
      <div class="actions">
        <button
          v-for="answer in CLOSING_ANSWERS"
          :key="answer"
          type="button"
          :class="['button', 'small', { primary: answer === 'complete' }]"
          :disabled="store.busy"
          @click="store.answerClosing(context.id, cause.key, answer)"
        >
          {{ words.closing[answer] }}
        </button>
      </div>
    </div>
    <div v-if="held" class="held" role="group" :aria-label="words.resume.title">
      <span role="status">{{ words.held(held) }}</span>
      <button type="button" class="button small" :disabled="store.busy" @click="store.settleHeld(context.id, 'skip')">
        {{ state === 'paused' ? words.resume.skip : words.resume.skipOnly }}
      </button>
      <button
        type="button"
        class="button small primary"
        :disabled="store.busy"
        @click="store.settleHeld(context.id, 'take')"
      >
        {{ state === 'active' ? words.resume.takeOnly : words.resume.take }}
      </button>
    </div>
    <div class="head">
      <h2 :id="`${context.id}-events`">{{ words.title }}</h2>
      <button type="button" class="button small" :disabled="store.busy" @click="store.refresh(context.id)">
        {{ store.busy ? words.refreshing : words.refresh }}
      </button>
    </div>
    <p v-if="!recent.length" class="notice">{{ words.none }}</p>
    <ul v-else class="facts">
      <li v-for="fact in recent" :key="fact.key">
        <span class="text">{{ fact.text }}</span>
        <span class="state">{{ words.states[fact.state] }}</span>
      </li>
    </ul>
  </section>
</template>

<style scoped>
.events {
  display: grid;
  gap: 10px;
}

.head,
.held,
.actions,
.line {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  align-items: center;
  margin: 0;
}

.head h2 {
  margin: 0;
  font-size: var(--text-l);
}

.closing {
  display: grid;
  gap: 6px;
}

.facts {
  display: grid;
  gap: 4px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.facts li {
  display: flex;
  gap: 10px;
  justify-content: space-between;
  min-width: 0;
}

.facts .text {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.facts .state {
  flex: none;
  color: var(--muted);
}
</style>
