<script setup lang="ts">
import MarkingDraft from './MarkingDraft.vue'
import { validMarkingGap, markingFields } from '../../../../../shared/studio/marking-contract'
import { useModelRules } from '../../../composables/use-model-rules'
import { computed, ref, watch } from 'vue'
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
  revision?: number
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
// Beide Eingaben teilen denselben vorläufigen Fehler. Speichern und
// Aktivieren sehen weiterhin ausschließlich die validierte Kopie.
const pendingGap = ref<number>()
const gapInvalid = computed(() => pendingGap.value !== undefined)
const ruleText = useModelRules()
watch(
  () => [props.environment, props.model.copy],
  () => {
    pendingGap.value = undefined
  }
)
const standard = ref(!props.openGroup)
function editorState(state: { dirty: boolean; standard: boolean }) {
  standard.value = state.standard
  emit('dirty', state.dirty)
}
const t = useProductMessages()
const copy = computed(() => props.model.copy)
const disabled = computed(() => props.dirty || gapInvalid.value || !standard.value)
const minimum = computed(() => copy.value?.gap ?? THRESHOLDS.gap)
const incompatible = computed(() => !!copy.value && copy.value.major !== markingTable.version.major)
const visibleDraft = computed(() => showMarking.value && !incompatible.value)
const showMarking = computed(() => standard.value || incompatible.value)
const preview = computed(() => ({
  gap: pendingGap.value ?? minimum.value,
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
function editDraft(raw: string | undefined) {
  if (gapInvalid.value) return
  const next = { ...props.model }
  if (raw === undefined) delete next.decisionDraft
  else next.decisionDraft = raw
  emit('edit', next)
}
function change(gap: number) {
  pendingGap.value = validMarkingGap(gap) ? undefined : gap
  if (gapInvalid.value || incompatible.value) return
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
            v-bind="markingFields.gap"
            :aria-invalid="gapInvalid"
            :disabled="incompatible"
            :value="pendingGap ?? copy.gap"
            @input="change(($event.target as HTMLInputElement).valueAsNumber)"
        /></label>
      </header>
      <p v-if="incompatible" role="alert">{{ t.incompatible }}</p>
      <p v-if="gapInvalid" role="alert">{{ ruleText.explanation.invalidGap }}</p>
      <RuleComparison v-else :rows="rows" />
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
    <MarkingDraft
      v-if="visibleDraft"
      v-show="!gapInvalid"
      :inert="gapInvalid"
      :key="JSON.stringify([environment, revision])"
      :raw="model.decisionDraft"
      :gap="minimum"
      @edit="editDraft"
    />
    <RuleEditor
      v-if="!incompatible"
      :environment="environment"
      :groups="model.groups"
      :minimum-gap="minimum"
      :pending-gap="pendingGap"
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
