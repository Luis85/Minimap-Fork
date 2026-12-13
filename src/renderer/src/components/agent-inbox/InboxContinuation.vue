<script setup lang="ts">
import { useMessages } from '../../composables/use-i18n'
import type { InboxMessage } from '../../../../shared/agent-inbox/model'
const mode = defineModel<InboxMessage['continuation']>({ default: 'none' })
const t = useMessages()
</script>
<template>
  <label
    >{{ t.inboxJobs.continuation }}
    <select v-model="mode">
      <option v-for="key in ['none', 'first', 'all'] as const" :key="key" :value="key">
        {{ t.inboxJobs.conditions[key] }}
      </option>
    </select>
  </label>
</template>
<style scoped>
label {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
  font-size: var(--text-m);
  color: var(--muted);
}
select {
  font: inherit;
  color: var(--text);
  background-color: var(--inset);
  padding-inline-start: 10px;
  border: 1px solid var(--field-line);
  border-radius: var(--radius-m);
}
</style>
