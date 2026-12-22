<script setup lang="ts">
import { computed } from 'vue'
import { useMessages } from '../../composables/use-i18n'
import type { Turn } from '../../../../shared/harness/turns'
defineProps<{ turn: Turn; visible: boolean }>()
const messages = useMessages()
const c = computed(() => messages.value.harnessDetails)
function state(text: string) {
  return Object.entries(c.value).find(([key]) => key === text)?.[1] ?? text
}
</script>
<template>
  <ol>
    <li v-for="(step, i) in turn.steps" :key="i">
      <div>
        {{ c[step.kind] }} <span v-if="step.state"> · {{ state(step.state) }}</span>
        <span v-if="step.duration != null">{{ step.duration }} {{ c.ms }}</span>
      </div>
      <template v-if="visible"
        ><strong>{{ step.name }}</strong>
        <pre v-if="step.output">{{ step.output }}</pre>
      </template>
    </li>
    <li v-if="!turn.steps.length">{{ c.unknown }}</li>
  </ol>
</template>
<style scoped>
ol {
  padding-left: 22px;
  border-left: 1px solid var(--line);
  margin-left: 8px;
}
li {
  padding: 6px;
  list-style: circle;
}
li::marker {
  color: var(--accent);
}
span {
  color: var(--muted);
}
</style>
