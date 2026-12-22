<script setup lang="ts">
import { computed } from 'vue'
import { currentLanguage } from '../../../composables/use-i18n'
import { useModelRules } from '../../../composables/use-model-rules'
import { decisionOperators } from '../../../../../shared/studio/decision-operators'
import type { DraftRow, MarkingDraftData } from '../../../../../shared/studio/marking-draft'
import { markingDraftWords as de } from '../../../../../shared/i18n/de/marking-draft'
import { markingDraftWords as en } from '../../../../../shared/i18n/en/marking-draft'
const props = defineProps<{ row: DraftRow; parameters: MarkingDraftData['table']['parameters'] }>()
const emit = defineEmits<{ edit: [value: DraftRow] }>()
const t = useModelRules()
const words = computed(() => ({ de, en })[currentLanguage()])
const facts = computed(() => ({
  top: t.value.top,
  second: t.value.second,
  distance: t.value.explanation.distance,
  keyed: t.value.keyed
}))
const limits = computed(() => ({ auto: words.value.auto, suggest: words.value.suggest, gap: t.value.gap }))
type Check = DraftRow['when'][number]
function replace(index: number, value: Check) {
  const when = props.row.when.map((part, i) => (i === index ? value : part))
  emit('edit', { ...props.row, when })
}
function fact(index: number, check: Check, name: string) {
  if (name === 'keyed') return replace(index, { fact: name, op: 'is', value: true })
  if (name === 'second' || name === 'distance' || name === 'top')
    replace(index, check.op === 'is' ? { fact: name, op: 'gte', value: 'auto' } : { ...check, fact: name })
}
function comparison(index: number, check: Check, name: string) {
  if (check.op === 'is') {
    if (name === 'yes' || name === 'no') replace(index, { ...check, value: name === 'yes' })
  } else if (name === 'lt' || name === 'gte') replace(index, { ...check, op: name })
}
function limit(index: number, check: Check, name: string) {
  if (check.op !== 'is' && (name === 'gap' || name === 'auto' || name === 'suggest'))
    replace(index, { ...check, value: name })
}
function selected(event: Event) {
  return (event.target as HTMLSelectElement).value
}
</script>
<template>
  <div v-for="(check, i) in row.when" :key="i" class="condition">
    <label
      >{{ words.check }} {{ i + 1 }}
      <select :value="check.fact" @change="fact(i, check, selected($event))">
        <option v-for="(label, key) in facts" :key="key" :value="key">{{ label }}</option>
      </select></label
    >
    <label
      >{{ words.operator }}
      <select
        v-if="check.op === 'is'"
        :value="check.value ? 'yes' : 'no'"
        @change="comparison(i, check, selected($event))"
      >
        <option value="yes">{{ words.yes }}</option>
        <option value="no">{{ words.no }}</option>
      </select>
      <select v-else :value="check.op" @change="comparison(i, check, selected($event))">
        <option v-for="op in decisionOperators.number.operators" :key="op" :value="op">
          {{ decisionOperators.number.symbols[op] }}
        </option>
      </select></label
    >
    <label v-if="check.op !== 'is'"
      >{{ words.limit }}
      <select :value="check.value" @change="limit(i, check, selected($event))">
        <option v-for="(label, key) in limits" :value="key" :key="key">{{ label }} · {{ parameters[key] }}</option>
      </select></label
    >
  </div>
</template>
<style scoped>
.condition {
  display: flex;
  align-items: end;
  gap: 12px;
  flex-wrap: wrap;
  margin-block: 10px;
}
label {
  display: grid;
  gap: 4px;
  color: var(--muted);
  font-size: var(--text-s);
  min-width: 0;
}
select {
  padding: 6px;
  color: var(--text);
  background: var(--inset);
  border: 1px solid var(--field-line);
  border-radius: var(--radius-m);
  min-width: 0;
}
</style>
