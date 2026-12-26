<script setup lang="ts">
/**
 * Ein Feld, dessen fremde Änderung auf eine Wahl wartet (REL-154), gezeigt und entschieden wie der Konflikt eines
 * Arbeitsstands (`WorkContextConflict.vue`): Basis und beide Fassungen, je eine Wahl. Ändert sich die fremde Fassung noch
 * einmal, sperrt die Karte die Wahl, bis neu verglichen ist. Kombiniert wird im Feld darüber, das offen bleibt.
 */
import { computed, nextTick, ref, useId, useTemplateRef, watch } from 'vue'
import type { PullRequest } from '../../../../shared/pull-requests'
import { usePrMessages } from '../../composables/use-pr-messages'
import { conflictOf, type PrField } from '../../pull-requests/edits'
import { usePrEditsStore } from '../../stores/pr-edits'
import WorkContextDecisionCard from '../work-contexts/WorkContextDecisionCard.vue'

const props = defineProps<{ pr: PullRequest; field: PrField; label: string }>()
const emit = defineEmits<{ chosen: [form: Element | null] }>()
const store = usePrEditsStore()
const t = usePrMessages()
const text = computed(() => t.value.workContextConflicts)
const headingId = useId()
const card = useTemplateRef<{ $el: HTMLElement }>('card')
const conflict = computed(() => conflictOf(store.editsOf(props.pr.id), props.field, props.pr))
/** Die fremde Fassung, die der Nutzer verglichen hat. */
const seen = ref<string>()
const stale = computed(() => !!conflict.value && seen.value !== conflict.value.other)
watch(
  conflict,
  (now, before) => {
    if (!now || !before) seen.value = now?.other
  },
  { immediate: true, flush: 'sync' }
)
const versions = computed(() =>
  conflict.value
    ? [
        { side: 'own' as const, caption: text.value.own, copy: conflict.value.own, action: text.value.keep },
        { side: 'other' as const, caption: text.value.other, copy: conflict.value.other, action: text.value.take }
      ]
    : []
)
function choose(side: 'own' | 'other') {
  if (stale.value || seen.value === undefined) return
  const form = card.value?.$el.closest('form') ?? null
  if (side === 'own') store.keep(props.pr.id, props.field, seen.value)
  else store.take(props.pr.id, props.field, seen.value)
  emit('chosen', form)
}

const focusIn = (selector: string) => card.value?.$el.querySelector<HTMLElement>(selector)?.focus()
async function recompare() {
  seen.value = conflict.value?.other
  await nextTick()
  focusIn('.choice')
}
// Ein neuer Konflikt kommt in den Blick, etwa nach „Neu laden“ oben; wer gerade tippt, behält seine Ansicht.
watch(
  () => !!conflict.value,
  (now) => {
    if (now && !document.activeElement?.matches('input, textarea')) card.value?.$el.scrollIntoView({ block: 'nearest' })
  },
  { flush: 'post' }
)
// Die gesperrte Wahl verlöre den Fokus; er geht auf „Neu vergleichen“.
watch(
  stale,
  async (now) => {
    const inside = !!card.value?.$el.contains(document.activeElement)
    if (!now || !inside) return
    await nextTick()
    focusIn('.recompare')
  },
  { flush: 'pre' }
)
</script>
<template>
  <WorkContextDecisionCard
    v-if="conflict"
    ref="card"
    class="pr-edit-conflict"
    tabindex="-1"
    :heading-id="headingId"
    :label="label"
    :state="stale ? text.states.changed : text.states.open"
    :changed="stale"
  >
    <div>
      <small>{{ text.base }}</small>
      <p class="copy">{{ conflict.base || text.empty }}</p>
    </div>
    <div class="versions" role="group" :aria-label="text.decisions(label)">
      <section v-for="version in versions" :key="version.side">
        <small>{{ version.caption }}</small>
        <p class="copy">{{ version.copy || text.empty }}</p>
        <button
          type="button"
          class="button choice"
          :disabled="stale"
          :aria-label="text.choose(version.caption)"
          @click="choose(version.side)"
        >
          {{ version.action }}
        </button>
      </section>
    </div>
    <button v-if="stale" type="button" class="button recompare" @click="recompare">{{ text.recompare }}</button>
  </WorkContextDecisionCard>
</template>
<style scoped>
.pr-edit-conflict {
  margin-block: 4px 14px;
}

small {
  color: var(--muted);
  font-size: var(--text-s);
}

.copy {
  margin: 0;
  max-height: 12em;
  overflow: auto;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}

/* Beide Fassungen gleich breit und gleich gewichtet. */
.versions {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}

.versions section {
  display: grid;
  grid-template-rows: auto 1fr auto;
  gap: 4px;
  margin: 0;
  padding: 8px;
  border: 1px solid var(--line);
  border-radius: 6px;
}

.button {
  justify-self: start;
}

@container (max-width: 520px) {
  .versions {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
