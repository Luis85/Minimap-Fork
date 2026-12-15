<script setup lang="ts">
import { computed, ref, shallowRef, onUnmounted } from 'vue'
import { useMessages } from '../../composables/use-i18n'
import { useStudioIdeasStore } from '../../stores/studio-ideas'
import { useResearchPoolStore } from '../../stores/research-pool'

const props = defineProps<{ text: string }>()
const ideas = useStudioIdeasStore()
const pool = useResearchPoolStore()
const t = useMessages()
const w = computed(() => t.value.studio.insight)
const preview = shallowRef<typeof ideas.feedbackTarget>()
const busy = ref(false)
const failed = ref(false)
onUnmounted(() => {
  preview.value = undefined
})
async function accept() {
  const target = preview.value
  if (!target || busy.value) return
  const value = props.text
  busy.value = true
  const ok = await ideas.appendFeedback(target, value, () => preview.value === target && props.text === value)
  busy.value = false
  if (ok) pool.close()
  else failed.value = true
}
</script>
<template>
  <section v-if="preview" data-transfer-preview>
    <strong>{{ preview.idea }} · {{ t.studio.ideas.version(preview.number) }}</strong>
    <p>{{ text }}</p>
    <p role="alert" v-if="failed">{{ w.error }}</p>
    <button type="button" class="button primary" data-transfer-confirm :disabled="busy" @click="accept">
      {{ w.confirm }}
    </button>
    <button type="button" class="button" data-transfer-cancel @click="preview = undefined">{{ w.cancel }}</button>
  </section>
  <button
    v-else-if="ideas.feedbackTarget"
    type="button"
    class="button"
    data-transfer-open
    @click="
      preview = ideas.feedbackTarget;
      failed = false
    "
  >
    {{ w.preview }}
  </button>
  <small v-else>{{ w.missing }}</small>
</template>
<style scoped>
section {
  display: grid;
  gap: 6px;
  border-block: 1px solid var(--line);
  padding-block: 10px;
}
p {
  white-space: pre-wrap;
  user-select: text;
  margin: 0;
}
</style>
