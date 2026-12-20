<script setup lang="ts">
/**
 * Die Entscheidungen an einem Feature (agent-driven-interactions/19, Q44) im Kopf seines Boards (`featureHints`):
 * die am Feature selbst und die an seinen Tickets, automatisch über die Session und von Hand verknüpft.
 */
import { computed } from 'vue'
import { linkedAtFeature } from '../../interactions/board-links'
import { useInteractionLinksStore } from '../../stores/interaction-links'
import { useInteractionsStore } from '../../stores/interactions'
import { useSessionsStore } from '../../stores/sessions'
import { useWorkflowStateStore } from '../../stores/workflow-state'
import LinkedDecisions from './LinkedDecisions.vue'

const props = defineProps<{ feature: { id: string } }>()
const store = useInteractionsStore()
const links = useInteractionLinksStore()
const workflow = useWorkflowStateStore()
const sessions = useSessionsStore()
// Mit den Sessions zählt eine frühere ID der Session (`replaces`) wie die heutige.
const board = computed(() => ({ tickets: workflow.tickets, features: workflow.features, sessions: sessions.sessions }))
const linked = computed(() => linkedAtFeature(store.items, links.manual, board.value, props.feature.id))
</script>

<template>
  <LinkedDecisions :linked="linked" />
</template>
