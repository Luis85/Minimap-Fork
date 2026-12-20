<script setup lang="ts">
/**
 * Die Entscheidungen an einem Ticket (agent-driven-interactions/19, Q44) als Beitrag der Erweiterung zu den
 * Hinweisen an einem Ticket (`ticketHints`): in Karte, Zeile und Details. Automatisch über die
 * Session des Tickets und von Hand im Rahmen verknüpft; geht die Erweiterung aus, sind sie weg.
 */
import { computed } from 'vue'
import { linkedAtTicket } from '../../interactions/board-links'
import { useInteractionLinksStore } from '../../stores/interaction-links'
import { useInteractionsStore } from '../../stores/interactions'
import { useSessionsStore } from '../../stores/sessions'
import { useWorkflowStateStore } from '../../stores/workflow-state'
import LinkedDecisions from './LinkedDecisions.vue'

/** Über der Kopie eines Tickets kommt nur der Worktree, kein Pfad: dann nichts. */
const props = defineProps<{ ticket: { path?: string | undefined } }>()
const store = useInteractionsStore()
const links = useInteractionLinksStore()
const workflow = useWorkflowStateStore()
const sessions = useSessionsStore()
// Mit den Sessions zählt eine frühere ID der Session (`replaces`) wie die heutige.
const board = computed(() => ({ tickets: workflow.tickets, features: workflow.features, sessions: sessions.sessions }))
const linked = computed(() => {
  const { path } = props.ticket
  return path === undefined ? [] : linkedAtTicket(store.items, links.manual, board.value, path)
})
</script>

<template>
  <LinkedDecisions :linked="linked" />
</template>
