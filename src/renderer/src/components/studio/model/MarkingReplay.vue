<script setup lang="ts">
import { computed, ref, shallowRef } from 'vue'
import { recordMarking, replayMarking } from '../../../../../shared/studio/marking-replay'
import { markingReplay as de } from '../../../../../shared/i18n/de/marking-replay'
import { markingReplay as en } from '../../../../../shared/i18n/en/marking-replay'
import { currentLanguage } from '../../../composables/use-i18n'
import { useModelRules } from '../../../composables/use-model-rules'

const props = defineProps<{ inputs: readonly [number, number | undefined, boolean] | undefined; gap: number }>()
const t = computed(() => ({ de, en })[currentLanguage()])
const labels = useModelRules()
const text = ref('')
const outcome = shallowRef<ReturnType<typeof replayMarking>>()
function record() {
  if (!props.inputs) return
  const sample = recordMarking(props.inputs, props.gap)
  if ('reason' in sample) {
    outcome.value = sample
    return
  }
  text.value = sample.value
  outcome.value = undefined
}
function clear() {
  text.value = ''
  outcome.value = undefined
}
</script>
<template>
  <details class="replay">
    <summary>{{ t.title }}</summary>
    <p>{{ t.description }}</p>
    <button type="button" class="button" :disabled="!inputs || !!text" @click="record">{{ t.record }}</button>
    <label
      >{{ t.data }}
      <textarea v-model="text" rows="3" spellcheck="false" autocomplete="off" @input="outcome = undefined" />
    </label>
    <button type="button" class="button" :disabled="!text" @click="outcome = replayMarking(text)">
      {{ t.replay }}
    </button>
    <button type="button" class="button quiet" :disabled="!text" @click="clear">{{ t.clear }}</button>
    <template v-if="outcome">
      <p role="alert" v-if="'reason' in outcome">{{ t[outcome.reason] }}</p>
      <p role="status" v-else>
        <strong>{{ t.matched }} · {{ labels[outcome.value.decision] }}</strong>
        <span>{{ t.row }} · {{ outcome.value.rule }}</span>
        <span>{{ labels.gap }} · {{ outcome.value.gap }}</span>
        <span>{{ labels.top }} · {{ outcome.value.facts.top }}</span>
        <span>{{ labels.second }} · {{ outcome.value.facts.second ?? labels.explanation.single }}</span>
        <span>{{ outcome.value.facts.keyed ? labels.keyed : labels.explanation.noKey }}</span>
      </p>
    </template>
  </details>
</template>
<style scoped>
.replay {
  margin-top: 12px;
}
summary {
  font-weight: 600;
  cursor: pointer;
}
p {
  color: var(--muted);
}
strong {
  color: var(--text);
  display: block;
}
span {
  display: block;
}
label {
  display: grid;
  gap: 6px;
  margin: 12px 0;
}
textarea {
  width: 100%;
  resize: vertical;
  overflow-wrap: anywhere;
  font-family: var(--mono);
}
</style>
