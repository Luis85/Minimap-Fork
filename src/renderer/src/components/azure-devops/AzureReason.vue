<script setup lang="ts">
/** Warum ein Zugriff nicht ging, als Wort; dazu der Befehl, wenn ihn der Nutzer selbst ausführen kann. */
import { computed } from 'vue'
import type { ConnectionReason } from '../../../../shared/azure-devops/reasons'
import { useMessages } from '../../composables/use-i18n'

const props = defineProps<{ reason: ConnectionReason }>()
const t = useMessages()
const COMMANDS: Partial<Record<ConnectionReason, string>> = {
  'extension-missing': 'az extension add --name azure-devops',
  'signed-out': 'az login'
}
const command = computed(() => COMMANDS[props.reason])
</script>

<template>
  <p class="reason" role="alert">
    <span>{{ t.azureDevOps.reasons[reason] }}</span>
    <code v-if="command">{{ command }}</code>
  </p>
</template>

<style scoped>
.reason {
  display: flex;
  flex-wrap: wrap;
  gap: 4px 12px;
  margin: 0;
  color: var(--red);
}
code {
  color: var(--text);
  font-family: var(--mono);
  user-select: all;
}
</style>
