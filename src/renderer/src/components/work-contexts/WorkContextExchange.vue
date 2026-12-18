<script setup lang="ts">
/**
 * Der Reiter „Markdown“ eines Arbeitsstands (M15, Ticket 67; Clickdummy Weg 08): Arbeitskopie aus den
 * Zuordnungen wählen, Abschnitte und Ableitungen wählen, „Export prüfen“ zeigt die Unterschiede zur
 * Datei, „Datei schreiben“ schreibt genau diese Vorschau. Kennungen stehen eingeklappt. Kein Commit,
 * kein Push: Die Datei liegt danach nur in der Arbeitskopie.
 */
import { computed, onMounted, watch } from 'vue'
import { EXCHANGE_FOLDER, exchangeFileName } from '../../../../shared/work-contexts/exchange-format'
import { useCheckoutNames } from '../../composables/use-checkout-names'
import { useMessages } from '../../composables/use-i18n'
import { useCheckoutSelectionStore } from '../../stores/checkout-selection'
import { useWorkContextAssignmentsStore } from '../../stores/work-context-assignments'
import { useWorkContextDerivationsStore } from '../../stores/work-context-derivations'
import { useWorkContextExchangeStore } from '../../stores/work-context-exchange'
import {
  defaultTarget,
  exportTargets,
  outcomeText,
  previewState,
  rowName,
  writable
} from '../../work-contexts/exchange'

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
const shown = computed(() => store.preview)
const rows = computed(() => shown.value?.rows.filter((row) => row.change !== 'same') ?? [])
const problem = computed(() => store.problem && t.value.workContexts.problems[store.problem.reason])
const chosen = (part: 'sections' | 'derivations', key: string) => store.selection?.[part].includes(key) ?? false

function start(): void {
  store.open(props.id, store.id === props.id ? store.checkoutId : defaultTarget(targets.value, selection.isCurrent))
}
onMounted(() => {
  void assignments.load()
  void derivations.load(props.id)
  start()
})
watch(() => props.id, start)
const pick = (checkoutId: string) => store.open(props.id, checkoutId)
</script>

<template>
  <section class="work-context-exchange" :aria-label="words.tab">
    <header>
      <h3>{{ words.heading }}</h3>
      <code>{{ path }}</code>
    </header>
    <p v-if="!targets.length" class="none" role="status">{{ words.noTarget }}</p>
    <fieldset v-else class="plain choices">
      <legend>{{ words.target }}</legend>
      <label v-for="row in targets" :key="row.checkoutId">
        <input
          type="radio"
          name="exchange-target"
          :checked="store.checkoutId === row.checkoutId"
          @change="pick(row.checkoutId)"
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
    <template v-if="shown">
      <p class="state" role="status">{{ previewState(shown, words) }}</p>
      <p v-if="shown.withheld.private || shown.withheld.notExported" class="muted">
        {{ words.withheld(shown.withheld.private, shown.withheld.notExported) }}
      </p>
      <fieldset v-if="shown.choices.length" class="plain choices">
        <legend>{{ words.sections }}</legend>
        <label v-for="choice in shown.choices" :key="choice.section">
          <input
            type="checkbox"
            :checked="chosen('sections', choice.section)"
            @change="store.toggle('sections', choice.section)"
          />
          {{ choice.name }}
        </label>
      </fieldset>
      <fieldset v-if="derivations.items.length" class="plain choices">
        <legend>{{ words.derivations }}</legend>
        <label v-for="item in derivations.items" :key="item.id">
          <input
            type="checkbox"
            :checked="chosen('derivations', item.id)"
            @change="store.toggle('derivations', item.id)"
          />
          {{ t.workContextDerivations.kinds[item.kind] }}
        </label>
      </fieldset>
      <p v-if="shown.refused.length" class="muted">{{ words.refused(shown.refused.length) }}</p>
      <ul class="rows">
        <li v-for="row in rows" :key="row.part + row.id" :data-change="row.change">
          <div class="head">
            <b>{{ rowName(row, words) }}</b>
            <span class="muted">{{ words.changes[row.change] }}</span>
          </div>
          <details v-if="row.id">
            <summary>{{ words.technicalId }}</summary>
            <code>{{ row.id }}</code>
          </details>
          <p v-if="row.change === 'removed'" class="muted">{{ words.hidden }}</p>
          <template v-else>
            <pre v-if="row.before" class="box before" :aria-label="words.file">{{ row.before.join('\n') }}</pre>
            <pre v-if="row.after" class="box after" :aria-label="words.next">{{ row.after.join('\n') }}</pre>
          </template>
        </li>
      </ul>
      <div class="actions">
        <button type="button" class="button small" @click="store.cancel()">{{ words.cancel }}</button>
        <button
          type="button"
          class="button small primary"
          :disabled="!writable(shown) || store.busy"
          @click="store.write()"
        >
          {{ words.write }}
        </button>
      </div>
    </template>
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
.head,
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
.none,
code {
  color: var(--muted);
  font-size: var(--text-s);
}
p {
  margin: 0;
}
.rows {
  display: grid;
  gap: 12px;
  margin: 0;
  padding: 0;
  list-style: none;
}
.rows li {
  display: grid;
  gap: 4px;
  min-width: 0;
}
.box {
  margin: 0;
  max-height: 12em;
  overflow: auto;
  white-space: pre-wrap;
}
</style>
