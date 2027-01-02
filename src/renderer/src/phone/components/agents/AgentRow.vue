<script setup lang="ts">
/** Ein Agent als Zeile: Name, wofür er da ist, womit er läuft und was er darf. */
import AgentPortrait from '../agent-chats/AgentPortrait.vue'
import { computed } from 'vue'
import type { AgentGlance } from '../../../../../shared/agent-editing'
import { useRemoteText } from '../../composables/use-remote-text'
import { unapprovedLook } from '../../state-looks'
import RowButton from '../ui/RowButton.vue'
import StateWord from '../ui/StateWord.vue'

const props = defineProps<{ agent: AgentGlance; /** Kennung der Zeile, zu der es zurückgeht. */ row: string }>()
const t = useRemoteText()
/** Ein Postfach führt nichts aus: Rechte und Aktivierung sagen dort nichts. */
const facts = computed(() => {
  const { provider, capabilityProfile, activation } = props.agent
  const words = t.value.agents
  if (provider === 'mailbox') return [words.providers.mailbox]
  return [words.providers[provider], words.right[capabilityProfile], words.activations[activation]]
})
</script>

<template>
  <RowButton :title="agent.name" :row="row">
    <template #mark
      ><AgentPortrait :address="'agent:' + agent.id" :name="agent.name" :avatar="agent.avatar"
    /></template>
    <StateWord v-if="agent.unapproved" :look="unapprovedLook" :text="t.agents.unapproved" />
    <span v-for="fact in facts" :key="fact">{{ fact }}</span>
    <span v-if="agent.description && agent.description !== agent.name" class="line-clamp-2 basis-full wrap-anywhere">{{
      agent.description
    }}</span>
  </RowButton>
</template>
