<script setup lang="ts">
import { computed, watch } from 'vue'
import { useWorkflowStateStore } from '../../stores/workflow-state'
import { useViewStore } from '../../stores/view'
import { useRunbook } from '../../composables/use-runbook'
import ReviewBugButton from './ReviewBugButton.vue'
import PointEvidencePanel from './PointEvidencePanel.vue'
import RunbookPanel from './RunbookPanel.vue'
import ReviewActions from './ReviewActions.vue'
import ReviewNotesPanel from './ReviewNotesPanel.vue'
import TicketReview from './TicketReview.vue'
const view = useViewStore()
const board = useWorkflowStateStore()
const path = computed(() => (view.view.kind === 'review' ? view.view.path : undefined))
const ticket = computed(() => board.tickets.find((item) => item.path === path.value))
const book = useRunbook(() => ticket.value)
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
    ><template #point="{ point, guide }"
      ><ReviewBugButton :ticket="ticket" :point="point" :guide="guide" /><PointEvidencePanel
        :ticket="ticket"
        :point="point" /></template
    ><template #actions="context"><ReviewActions v-bind="context" /></template
    ><template #notes="{ notes }"><ReviewNotesPanel :model="notes" :path="ticket.path" /></template
    ><template #runbook="{ notes }"><RunbookPanel :model="book" :notes="notes" /></template
  ></TicketReview>
</template>
