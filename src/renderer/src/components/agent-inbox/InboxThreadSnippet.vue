<script setup lang="ts">
import type { AgentProfile } from '../../../../shared/agent-profiles/model'
import InboxAgentMark from './InboxAgentMark.vue'
defineProps<{ profile: AgentProfile | undefined; sender: string; body: string }>()
</script>
<template>
  <span>
    <InboxAgentMark v-if="profile" :id="profile.id" :mailbox="profile.provider === 'mailbox'" :person="profile" /><b
      >{{ sender }}:</b
    >
    {{ body }}
  </span>
</template>
<style scoped>
b {
  color: var(--text);
  font-weight: 600;
}
</style>
