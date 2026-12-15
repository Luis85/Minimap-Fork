<script setup lang="ts">
import { computed, watch } from 'vue'
import type { Ticket } from '../../../../shared/workflow/model'
import { useMessages } from '../../composables/use-i18n'
import { useIndependentReviewStore } from '../../stores/independent-review'
const props = defineProps<{ ticket: Ticket }>()
const store = useIndependentReviewStore()
const t = useMessages()
const words = computed(() => t.value.workflow.review)
const report = computed(() => store.state?.report)
watch([() => props.ticket.path, () => props.ticket.hash], ([path], _, cleanup) => cleanup(store.follow(path)), {
  immediate: true
})
</script>
<template>
  <div v-if="store.state" class="independent-review">
    <label>
      <input type="checkbox" :checked="store.state.enabled" :disabled="store.busy" @change="store.toggle()" />
      {{ words.independent.option }}
    </label>
    <p v-if="store.failed" role="alert">{{ words.independent.failed }}</p>
    <template v-if="store.state.state !== 'idle'">
      <h2>{{ words.independent.title }} · {{ words.independent[store.state.state] }}</h2>
      <code v-if="store.state.head" :title="report?.revision">{{ store.state.head.slice(0, 8) }}</code>
      <template v-if="report">
        <p v-if="store.state.state === 'complete'">{{ words[report.verdict.verdict] }} · {{ report.verdict.reason }}</p>
        <ul>
          <li v-for="(line, index) in report.observations" :key="index">{{ line }}</li>
        </ul>
        <template v-if="report.unchecked.length">
          <strong>{{ words.independent.unchecked }}</strong>
          <ul>
            <li v-for="(line, index) in report.unchecked" :key="index">{{ line }}</li>
          </ul>
        </template>
      </template>
    </template>
  </div>
</template>
<style scoped>
.independent-review {
  margin-top: 12px;
  overflow-wrap: anywhere;
  line-height: 1.5;
}
label {
  display: flex;
  align-items: baseline;
  gap: 6px;
  color: var(--muted);
  font-size: var(--text-m);
}
h2 {
  padding-top: 10px;
}
ul {
  margin-block: 4px;
  padding-left: 18px;
}
</style>
