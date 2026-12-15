<script setup lang="ts">
import { computed, watch } from 'vue'
import { useWorkflowStateStore } from '../../stores/workflow-state'
import { useViewStore } from '../../stores/view'
import ReviewNotesPanel from './ReviewNotesPanel.vue'
import TicketReview from './TicketReview.vue'
const view = useViewStore()
const board = useWorkflowStateStore()
const path = computed(() => (view.view.kind === 'review' ? view.view.path : undefined))
const ticket = computed(() => board.tickets.find((item) => item.path === path.value))
watch(
  [path, ticket, () => board.snapshot] as const,
  ([current, found, snapshot]) => {
    if (current !== undefined && snapshot && !found) void view.navigate({ type: 'features' }, { ask: false })
  },
  { immediate: true }
)
</script>
<template>
  <TicketReview v-if="ticket" :key="ticket.path" :ticket="ticket"
    ><template #notes="{ notes }"><ReviewNotesPanel :model="notes" /></template
  ></TicketReview>
</template>
