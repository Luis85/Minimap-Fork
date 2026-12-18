<script setup lang="ts">
/** Arbeitsstand-Zugang über lokales MCP für diesen Start einer Claude-Terminal-Session (M15, Ticket 69). */
import type { AgentProviderId } from '../../../../shared/agent-provider'
import { useMessages } from '../../composables/use-i18n'

defineProps<{ providerId: AgentProviderId; disabled: boolean }>()
const chosen = defineModel<boolean | undefined>()
const t = useMessages()
</script>

<template>
  <label v-if="providerId === 'claude'" class="work-contexts">
    <input v-model="chosen" type="checkbox" :disabled="disabled" />
    {{ t.sessionDialogs.newSession.workContexts }}
  </label>
</template>

<style scoped>
.work-contexts {
  display: flex;
  align-items: center;
  gap: 8px;
}
</style>
