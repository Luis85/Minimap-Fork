<script setup lang="ts">
import { computed } from 'vue'
import type { InboxSetupFile } from '../../../../shared/agent-inbox/project-setup'
import { useMessages } from '../../composables/use-i18n'

defineProps<{ files: InboxSetupFile[] }>()
const messages = useMessages()
const words = computed(() => messages.value.inboxAccess.setup)
</script>
<template>
  <details v-for="file in files" :key="file.path">
    <summary><code>{{ file.path }}</code><span>{{ words.status[file.status] }}</span></summary>
    <pre v-if="file.status !== 'preserved'">{{ file.content }}</pre>
  </details>
</template>
<style scoped>
summary {
  cursor: pointer;
  color: var(--muted);
  font-size: var(--text-s);
  padding: 6px 0;
  overflow-wrap: anywhere;
}
code {
  font-family: var(--mono);
}
summary span {
  margin-inline-start: 8px;
  float: right;
}
pre {
  margin: 8px 0;
  max-height: 200px;
  overflow: auto;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
  font: var(--text-s)/1.5 var(--mono);
  background: var(--inset);
  padding: 10px;
  user-select: text;
}
</style>
