<script setup lang="ts">
/**
 * Der Reiter „Markdown“ eines Arbeitsstands (M15, Ticket 67; Clickdummy Weg 08): Arbeitskopie aus den
 * Zuordnungen wählen, „Export prüfen“ zeigt die Unterschiede zur Datei (`WorkContextExchangePreview.vue`),
 * „Datei schreiben“ schreibt genau diese Vorschau. Kein Commit, kein Push: Die Datei liegt danach nur in
 * der Arbeitskopie.
 */
import { computed, onMounted, watch } from 'vue'
import { EXCHANGE_FOLDER, exchangeFileName } from '../../../../shared/work-contexts/exchange-format'
import { useCheckoutNames } from '../../composables/use-checkout-names'
import { useMessages } from '../../composables/use-i18n'
import { useCheckoutSelectionStore } from '../../stores/checkout-selection'
import { useWorkContextAssignmentsStore } from '../../stores/work-context-assignments'
import { useWorkContextDerivationsStore } from '../../stores/work-context-derivations'
import { useWorkContextExchangeStore } from '../../stores/work-context-exchange'
import { defaultTarget, exportTargets, outcomeText } from '../../work-contexts/exchange'
import WorkContextExchangePreview from './WorkContextExchangePreview.vue'

const props = defineProps<{ id: string }>()

const t = useMessages()
const words = computed(() => t.value.workContextExchange)
const store = useWorkContextExchangeStore()
const assignments = useWorkContextAssignmentsStore()
const derivations = useWorkContextDerivationsStore()
const selection = useCheckoutSelectionStore()
const { nameOf } = useCheckoutNames()

const path = computed(() => [...EXCHANGE_FOLDER, exchangeFileName(props.id)].join('/'))
const targets = computed(() => exportTargets(assignments.of(props.id)))
const problem = computed(() => store.problem && t.value.workContexts.problems[store.problem.reason])

/** Ohne gewähltes Ziel nur die aktuelle Arbeitskopie vorbelegen, sobald die Zuordnungen da sind. */
function start(): void {
  const kept = store.id === props.id ? store.checkoutId : undefined
  store.open(props.id, kept ?? defaultTarget(targets.value, selection.isCurrent))
}
onMounted(() => {
  void assignments.load()
  void derivations.load(props.id)
  start()
})
watch([() => props.id, targets], start)
</script>

<template>
  <section class="work-context-exchange" :aria-label="words.tab">
    <header>
      <h3>{{ words.heading }}</h3>
      <code>{{ path }}</code>
    </header>
    <p v-if="!targets.length" class="muted" role="status">{{ words.noTarget }}</p>
    <fieldset v-else class="plain choices">
      <legend>{{ words.target }}</legend>
      <label v-for="row in targets" :key="row.checkoutId">
        <input
          type="radio"
          name="exchange-target"
          :checked="store.checkoutId === row.checkoutId"
          @change="store.open(id, row.checkoutId)"
        />
        {{ nameOf(row.path) }}
      </label>
    </fieldset>
    <p class="notice">{{ words.readable }}</p>
    <div class="actions">
      <button type="button" class="button small" :disabled="!store.checkoutId || store.busy" @click="store.check()">
        {{ words.check }}
      </button>
    </div>
    <WorkContextExchangePreview v-if="store.preview" :preview="store.preview" />
    <p v-if="store.outcome" role="status">{{ outcomeText(store.outcome, words, path) }}</p>
    <p v-if="problem" class="notice" role="alert">{{ problem }}</p>
  </section>
</template>

<style scoped>
.work-context-exchange {
  display: grid;
  gap: 8px;
}
header,
.actions {
  display: flex;
  align-items: center;
  gap: 8px;
}
h3 {
  margin: 0;
  font-size: var(--text-base);
}
.choices {
  display: flex;
  flex-wrap: wrap;
  gap: 4px 12px;
}
.muted,
code {
  color: var(--muted);
  font-size: var(--text-s);
}
p {
  margin: 0;
}
</style>
