<script setup lang="ts">
import { computed, ref } from 'vue'
import RuleActivation from './RuleActivation.vue'
import MarkingExplanation from './MarkingExplanation.vue'
import RuleComparison from './RuleComparison.vue'
import { markingTable } from '../../../../../shared/studio/marking-definition'
import { THRESHOLDS } from '../../../../../shared/studio/marking-rule'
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
const standard = ref(!props.openGroup)
function editorState(state: { dirty: boolean; standard: boolean }) {
  standard.value = state.standard
  emit('dirty', state.dirty)
}
const t = useProductMessages()
const copy = computed(() => props.model.copy)
const disabled = computed(() => props.dirty || !standard.value)
const minimum = computed(() => copy.value?.gap ?? THRESHOLDS.gap)
const incompatible = computed(() => !!copy.value && copy.value.major !== markingTable.version.major)
const showMarking = computed(() => standard.value || incompatible.value)
const preview = computed(() => ({
  gap: minimum.value,
  variant: copy.value ? t.value.copy : t.value.original,
  activeGap: props.environment ? (props.active?.gap ?? THRESHOLDS.gap) : undefined
}))
const rows = computed(() => {
  const base: { label: string; gap: number }[] = [{ label: t.value.original, gap: THRESHOLDS.gap }]
  if (copy.value) {
    base.push({ label: t.value.copy, gap: copy.value.gap })
    if (incompatible.value || copy.value.base !== THRESHOLDS.gap)
      base.unshift({ label: t.value.baseline, gap: copy.value.base })
  }
  return base
})
function change(gap: number) {
  if (!Number.isSafeInteger(gap) || gap < 0 || gap > 100 || incompatible.value) return
  emit('edit', {
    ...props.model,
    copy: { major: markingTable.version.major, base: copy.value?.base ?? THRESHOLDS.gap, gap }
  })
}
</script>
<template>
  <section class="variants">
    <div v-if="showMarking" class="marking">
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
      <p v-if="incompatible" role="alert">{{ t.incompatible }}</p>
      <RuleComparison :rows="rows" />
      <MarkingExplanation v-if="!incompatible" :key="environment ?? ''" v-bind="preview" />
      <RuleActivation
        v-if="environment"
        :copy="copy"
        :active="active"
        :incompatible="incompatible"
        :dirty="dirty"
        :disabled="disabled"
        @select="(value) => emit('select', value)"
      />
    </div>
    <RuleEditor
      v-if="!incompatible"
      :environment="environment"
      :groups="model.groups"
      :minimum-gap="minimum"
      :open-group="openGroup"
      @state="editorState"
      @blocked="emit('blocked')"
      @gap="change"
      @groups="(groups) => emit('edit', { ...model, groups })"
    />
  </section>
</template>
<style scoped>
.marking,
.variants {
  display: grid;
  min-width: 0;
  gap: 14px;
}
header,
label {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}
h3 {
  margin: 0 0 4px;
}
header > div {
  margin-right: auto;
}
span {
  font-size: var(--text-s);
  color: var(--muted);
}
input {
  max-width: 84px;
}
</style>
