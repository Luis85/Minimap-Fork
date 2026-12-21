<script setup lang="ts">
import { computed, ref } from 'vue'
import { markingDecision, THRESHOLDS } from '../../../../../shared/studio/marking-rule'
import type { ProductModel, ProductView } from '../../../../../shared/studio/product-model'
import { useProductMessages } from '../../../composables/use-product-messages'
import RuleEditor from './RuleEditor.vue'
const props = defineProps<{
  model: ProductModel
  active: ProductView['active']
  environment?: string | undefined
  dirty: boolean
  openGroup?: string | undefined
}>()
const emit = defineEmits<{
  edit: [model: ProductModel]
  select: [copy: boolean]
  dirty: [value: boolean]
  blocked: []
}>()
const standard = ref(false)
function editorState(state: { dirty: boolean; standard: boolean }) {
  standard.value = state.standard
  emit('dirty', state.dirty)
}
const t = useProductMessages()
const copy = computed(() => props.model.copy)
const incompatible = computed(() => !!copy.value && copy.value.major !== 1)
const rows = computed(() => {
  const base = [{ label: t.value.original, gap: THRESHOLDS.gap as number }]
  if (copy.value) {
    base.push({ label: t.value.copy, gap: copy.value.gap })
    if (incompatible.value || copy.value.base !== THRESHOLDS.gap)
      base.unshift({ label: t.value.baseline, gap: copy.value.base })
  }
  return base
})
function change(gap: number) {
  if (!Number.isSafeInteger(gap) || gap < 0 || gap > 100 || incompatible.value) return
  emit('edit', { ...props.model, copy: { major: 1, base: copy.value?.base ?? THRESHOLDS.gap, gap } })
}
function outcome(second: number, gap: number) {
  const result = markingDecision(95, second, true, gap)
  return result === 'missing' ? t.value.missingTarget : t.value[result]
}
</script>
<template>
  <section class="variants">
    <header>
      <div>
        <h3>{{ t.decision }}</h3>
        <span>{{ t.ruleHelp }}</span>
      </div>
      <button v-if="!copy" type="button" class="button" @click="change(THRESHOLDS.gap)">{{ t.makeCopy }}</button>
      <label v-else
        >{{ t.minimum
        }}<input
          type="number"
          min="0"
          max="100"
          :disabled="incompatible"
          :value="copy.gap"
          @change="change(($event.target as HTMLInputElement).valueAsNumber)"
      /></label>
    </header>
    <div class="scroll">
      <table :aria-label="t.compare">
        <thead>
          <tr>
            <th>{{ t.version }}</th>
            <th>{{ t.minimum }}</th>
            <th v-for="second in [64, 65, 66]" :key="second">95 / {{ second }}</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="row in rows" :key="row.label">
            <th>{{ row.label }}</th>
            <td>{{ row.gap }}</td>
            <td
              v-for="second in [64, 65, 66]"
              :key="second"
              :class="{ changed: outcome(second, row.gap) !== outcome(second, THRESHOLDS.gap) }"
            >
              {{ outcome(second, row.gap) }}
            </td>
          </tr>
        </tbody>
      </table>
    </div>
    <p v-if="incompatible" role="alert">{{ t.incompatible }}</p>
    <footer v-if="environment">
      <span
        >{{ t.active }} ·
        {{
          active
            ? t.copy + ' · ' + t.version + ' ' + active.revision + ' · ' + t.minimum + ' ' + active.gap
            : t.original
        }}</span
      >
      <button
        v-if="copy && !incompatible"
        class="button"
        type="button"
        :disabled="dirty || !standard"
        @click="emit('select', true)"
      >
        {{ t.activate }}
      </button>
      <button v-if="active" class="button" type="button" @click="emit('select', false)">{{ t.reset }}</button>
      <small v-if="copy && dirty">{{ t.saveFirst }}</small>
    </footer>
    <RuleEditor
      v-if="!incompatible"
      :environment="environment"
      :groups="model.groups"
      :minimum-gap="copy?.gap ?? THRESHOLDS.gap"
      :open-group="openGroup"
      @state="editorState"
      @blocked="emit('blocked')"
      @gap="change"
      @groups="(groups) => emit('edit', { ...model, groups })"
    />
  </section>
</template>
<style scoped>
.variants {
  display: grid;
  min-width: 0;
  gap: 14px;
}
header,
footer,
label {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}
h3 {
  margin: 0 0 4px;
}
header > div,
footer > span {
  margin-right: auto;
}
span,
small {
  font-size: var(--text-s);
  color: var(--muted);
}
input {
  max-width: 84px;
}
.scroll {
  overflow: auto;
}
table {
  width: 100%;
  border-collapse: collapse;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}
th,
td {
  text-align: start;
  padding: 9px 10px;
  border-bottom: 1px solid var(--line);
}
thead th {
  font-weight: 500;
  color: var(--muted);
  background: var(--inset);
}
.changed {
  font-weight: 650;
  box-shadow: inset 0 -2px var(--accent);
}
</style>
