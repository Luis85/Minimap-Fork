<script setup lang="ts">
/**
 * Technische Ereignisse eines Arbeitsstands im Editor (M15, Ticket 62; Clickdummy Weg 10). Oben der
 * Abschlussvorschlag (`WorkContextClosing`). Darunter das Vorgemerkte aus Pause
 * oder Abschluss mit „Ohne Übernahme“ und „Übernehmen und fortsetzen“, dann die erfassten Fakten mit
 * ihrer Wirkung als Wort und „Arbeitsstand aktualisieren“, das keinen Modellaufruf startet.
 * Mit `part` zeigt der Editor die Fragen über allen Reitern und die Liste im Reiter Versionen.
 */
import { computed, watch } from 'vue'
import { useMessages } from '../../composables/use-i18n'
import { useWorkContextEventsStore } from '../../stores/work-context-events'
import { closingCause, heldCount } from '../../../../shared/work-contexts/events'
import type { WorkContext } from '../../../../shared/work-contexts/model'
import WorkContextClosing from './WorkContextClosing.vue'

const props = withDefaults(defineProps<{ context: WorkContext; part?: 'prompts' | 'list' | 'all' }>(), {
  part: 'all'
})

/** Wie viele der jüngsten Fakten die Liste zeigt. */
const SHOWN = 8

const t = useMessages()
const words = computed(() => t.value.workContextEvents)
const store = useWorkContextEventsStore()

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
</script>

<template>
  <div v-if="part === 'prompts' && (cause || held)" class="events">
    <WorkContextClosing v-if="cause" :context="context" :cause="cause" />
    <div v-if="held" class="control-row held" role="group" :aria-label="words.resume.title">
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
  </div>
  <section v-if="part !== 'prompts'" class="events" :aria-labelledby="`${context.id}-events`">
    <WorkContextEvents v-if="part === 'all'" :context="context" part="prompts" />
    <div class="control-row head">
      <h2 :id="`${context.id}-events`">{{ words.title }}</h2>
      <button type="button" class="button small" :disabled="store.busy" @click="store.refresh(context.id)">
        {{ store.busy ? words.refreshing : words.refresh }}
      </button>
    </div>
    <p v-if="!recent.length" class="notice">{{ words.none }}</p>
    <ul v-else class="compact-list facts">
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

.head h2 {
  margin: 0;
  font-size: var(--text-l);
}

.facts {
  gap: 4px;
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
