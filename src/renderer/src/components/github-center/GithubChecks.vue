<script setup lang="ts">
import { computed } from 'vue'
import type { PrInspection } from '../../../../shared/pull-requests'
import { useGithubMessages } from '../../composables/use-github-messages'
const props = defineProps<{ inspection: PrInspection }>()
const messages = useGithubMessages()
const status = computed(() => {
  if (props.inspection.checksPassed === undefined) return messages.value.pullRequests.unknown
  return props.inspection.checksPassed ? messages.value.pullRequests.ciReady : messages.value.pullRequests.ciOpen
})
</script>
<template>
  <details v-if="inspection.checks.length" class="checks">
    <summary>{{ messages.githubCenter.checks }} · {{ status }}</summary>
    <p v-for="(text, i) in inspection.checks" :key="i">{{ text }}</p>
  </details>
</template>
<style scoped>
.checks {
  margin-bottom: 14px;
  border-bottom: 1px solid var(--line);
  font-size: var(--text-s);
  overflow-wrap: anywhere;
}
.checks summary {
  font-weight: 600;
}
</style>
