<script setup lang="ts">
/** Zeigt den Wortlaut eines Feedback-Posts samt sonst unsichtbaren Zeichen (release/08). */
import { computed } from 'vue'
import { feedbackVisibleParts } from '../../frame/feedback-visible'

const props = defineProps<{ text: string }>()
const parts = computed(() => feedbackVisibleParts(props.text))
</script>

<template>
  <span>
    <template v-for="(part, index) in parts" :key="index">
      <bdi v-if="part.marked" dir="ltr" class="codepoints">{{ part.text }}</bdi>
      <template v-else>{{ part.text }}</template>
    </template>
  </span>
</template>

<style scoped>
.codepoints {
  border-radius: var(--radius-s);
  background: var(--hover);
  font-family: var(--mono);
}
</style>
