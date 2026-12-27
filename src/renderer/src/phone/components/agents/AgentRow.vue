<script setup lang="ts">
/** Ein Agent als Zeile: Name, wofür er da ist, womit er läuft und was er darf. */
import { computed, useTemplateRef } from 'vue'
import type { AgentGlance } from '../../../../../shared/agent-editing'
import { useRemoteText } from '../../composables/use-remote-text'
import { useRowFocus } from '../../composables/use-view-focus'
import { unapprovedLook } from '../../state-looks'
import StateWord from '../ui/StateWord.vue'

const props = defineProps<{ agent: AgentGlance; /** Kennung der Zeile, zu der es zurückgeht. */ row: string }>()
defineEmits<{ open: [] }>()
const t = useRemoteText()
useRowFocus(useTemplateRef('button'), () => props.row)
/** Ein Postfach führt nichts aus: Rechte und Aktivierung sagen dort nichts. */
const facts = computed(() => {
  const { provider, capabilityProfile, activation } = props.agent
  const words = t.value.agents
  if (provider === 'mailbox') return [words.providers.mailbox]
  return [words.providers[provider], words.right[capabilityProfile], words.activations[activation]]
})
</script>

<template>
  <button ref="button" type="button" data-slot="row" class="row-button" @click="$emit('open')">
    <span data-slot="row-title" class="row-title">{{ agent.name }}</span>
    <span v-if="agent.description && agent.description !== agent.name" class="about">{{ agent.description }}</span>
    <span data-slot="row-meta" class="row-meta">
      <StateWord v-if="agent.unapproved" :look="unapprovedLook" :text="t.agents.unapproved" />
      <span v-for="fact in facts" :key="fact">{{ fact }}</span>
    </span>
  </button>
</template>

<style scoped>
.about {
  display: -webkit-box;
  margin-top: 2px;
  overflow: hidden;
  font-size: var(--text-m);
  overflow-wrap: anywhere;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
}
</style>
