<script setup lang="ts">
import { computed } from 'vue'
import type { AgentOverview } from '../../../../shared/contract/minimap-agents'
import type { InboxGrant } from '../../../../shared/agent-inbox/access'
import { useInboxProfileMessages } from '../../composables/use-inbox-profile-messages'
import InboxAgentMark from './InboxAgentMark.vue'

defineProps<{
  access?: AgentOverview['activation']
  row: {
    agent: { id: string; name: string; description: string }
    detail: { mailbox: boolean; temporary: InboxGrant | undefined; statusText: string } | undefined
    form: string | undefined
    provider: string | undefined
    activation: string | undefined
    state: string
    statusText: string
  }
}>()
const emit = defineEmits<{ select: []; review: [] }>()
const t = useInboxProfileMessages()
const words = computed(() => t.value.inboxProfile)
</script>
<template>
  <tr>
    <td>
      <button v-if="row.detail" type="button" @click="emit('select')">
        <InboxAgentMark :id="row.agent.id" :mailbox="row.detail.mailbox" />{{ row.agent.name }}
      </button>
      <strong v-else>{{ row.agent.name }}</strong>
      <small v-if="row.form">{{ words.minimapAgent.project.label }} · {{ row.form }}</small>
      <small>{{ row.agent.description }}</small>
      <small v-if="row.detail?.temporary">{{ words.temporary }}</small>
    </td>
    <td>{{ row.provider ?? '—' }}</td>
    <td>{{ row.activation ?? '—' }}</td>
    <td>
      <span class="state" :data-state="row.state">{{ row.statusText }}</span>
      <small v-if="row.form && row.detail">{{ t.inbox.title }} · {{ row.detail.statusText }}</small>
      <button
        v-if="access && (access.canActivate || access.canRevoke)"
        class="activation"
        type="button"
        :aria-label="words.minimapAgent.activation.forAgent(row.agent.id)"
        @click="emit('review')"
      >
        {{ words.minimapAgent.activation.action[access.state] }} · {{ t.agentAccess.levels[access.effective] }}
      </button>
    </td>
  </tr>
</template>
<style scoped>
/* Die Klickfläche des Namens erstreckt sich sonst über die ganze Zeile. */
button.activation {
  display: block;
  position: relative;
  z-index: 1;
  text-decoration: underline;
  text-underline-offset: 3px;
}
button.activation:focus-visible {
  outline: 2px solid var(--accent);
}

.state {
  color: var(--muted);
  font-weight: 600;
}
.state::before {
  display: inline-block;
  width: 6px;
  height: 6px;
  content: '';
  margin-right: 5px;
  border-radius: var(--radius-round);
  background: currentColor;
}
.state[data-state='busy'],
.state[data-state='thinking'] {
  color: var(--blue);
}
.state[data-state='duplicate'],
.state[data-state='profile-invalid'],
.state[data-state='offline'],
.state[data-state='brain-failed'],
.state[data-state='delivery-failed'],
.state[data-state='behavior-invalid'],
.state[data-state='halted'],
.state[data-state='journal-unavailable'] {
  color: var(--red);
}
</style>
