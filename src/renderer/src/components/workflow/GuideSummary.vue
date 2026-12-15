<script setup lang="ts">
import { computed } from 'vue'
import type { GuidedReview } from '../../composables/use-guided-review'
import type { ReviewContext } from '../../composables/use-review-actions'
import { manualCount } from '../../workflow/guide-points'
import { useMessages } from '../../composables/use-i18n'
const props = defineProps<{ guide: GuidedReview; decision: ReviewContext['decision'] }>()
const t = useMessages()
const words = computed(() => t.value.workflow.guide)
const manual = computed(() => manualCount(props.decision))
</script>
<template>
  <div class="guide-summary">
    <slot />
    <p v-if="manual">{{ words.manual(manual, decision.rows.length) }}</p>
    <ul>
      <li v-for="item in guide.points" :key="item.id">
        <button type="button" @click="guide.go(item.id)">
          <span>{{ item.title }} <small>{{ item.expected }}</small></span
          ><strong>{{ words[guide.mark(item)] }}</strong>
        </button>
      </li>
    </ul>
  </div>
</template>
<style scoped>
ul {
  list-style: none;
  padding: 0;
  margin: 0 0 16px;
}
li button {
  display: flex;
  align-items: baseline;
  gap: 10px;
  justify-content: space-between;
  width: 100%;
  padding: 12px 8px;
  background: transparent;
  color: var(--text);
  font: inherit;
  text-align: left;
  border: 0;
  border-bottom: 1px solid var(--line);
  cursor: pointer;
}
li button:hover {
  background: var(--hover);
}
small,
li strong {
  font-size: var(--text-m);
  color: var(--muted);
}
li strong {
  flex: none;
}
@container review (max-width:560px) {
  small {
    display: block;
  }
}
</style>
