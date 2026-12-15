<script setup lang="ts">
import { computed, ref } from 'vue'
import { reviewBugs } from '../../../../shared/workflow/review-bug'
import type { Ticket } from '../../../../shared/workflow/model'
import { columnOf, isReviewColumn, isClosed, isArchived } from '../../../../shared/workflow/board'
import { useWorkflowStateStore } from '../../stores/workflow-state'
import { useWorkflowNavigationStore } from '../../stores/workflow-navigation'
import { useGuideStore } from '../../stores/guide'
import { useMessages } from '../../composables/use-i18n'
import BacklogSection from './BacklogSection.vue'
const props = defineProps<{ ticket?: Ticket; pointId?: string }>()
const state = useWorkflowStateStore()
const nav = useWorkflowNavigationStore()
const guides = useGuideStore()
const t = useMessages()
const open = ref(true)
const words = computed(() => t.value.workflow.reviewBug)
const bugs = computed(() =>
  reviewBugs(state.tickets, props.ticket?.path).filter((bug) => !props.pointId || bug.origin.pointId === props.pointId)
)
const origin = computed(() => props.ticket && reviewBugs([props.ticket])[0]?.origin)
const source = computed(() => state.tickets.find((item) => item.path === origin.value?.path))
function visit() {
  const item = source.value
  if (!item || !origin.value) return
  if (
    state.config &&
    !isClosed(item) &&
    !isArchived(item) &&
    isReviewColumn(columnOf(item, state.config), state.config)
  ) {
    guides.start(item.path, origin.value.pointId)
    nav.openReview(item.path)
  } else nav.openTicket(item.path)
}
</script>
<template>
  <template v-if="ticket">
    <button v-if="origin && source" type="button" class="button quiet bug-origin" @click="visit">
      {{ words.origin }} · #{{ source.number }} · {{ origin.pointTitle }}
    </button>
    <span v-else-if="origin">{{ words.missing }}</span>
    <button
      v-for="bug in bugs"
      :key="bug.ticket.path"
      class="button quiet bug-link"
      type="button"
      @click="nav.openTicket(bug.ticket.path)"
    >
      #{{ bug.ticket.number }} · {{ bug.ticket.title }}
    </button>
  </template>
  <BacklogSection
    v-else-if="bugs.length"
    id="reported-bugs"
    :title="words.reported"
    :count="bugs.length"
    :open="open"
    :attention="{ needsYou: 0, running: 0 }"
    @toggle="open = !open"
  >
    <ul v-if="open">
      <li v-for="bug in bugs" :key="bug.ticket.path">
        <button type="button" class="bug-row" @click="nav.openTicket(bug.ticket.path)">
          <span
            >{{ bug.ticket.feature }} #{{ bug.ticket.number }} · {{ bug.ticket.title
            }}<small>{{ bug.origin.pointTitle }} · {{ bug.origin.revision.split(':')[0]?.slice(0, 8) }}</small></span
          >
          <strong v-if="state.config">{{ state.columnTitle(columnOf(bug.ticket, state.config)) }}</strong>
        </button>
      </li>
    </ul>
  </BacklogSection>
</template>
<style scoped>
ul {
  list-style: none;
  padding: 0;
  margin: 0 0 16px;
}
.bug-row {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  gap: 12px;
  width: 100%;
  text-align: left;
  background: none;
  border: 0;
  border-bottom: 1px solid var(--line);
  font: inherit;
  color: var(--text);
  padding: 10px 8px;
  cursor: pointer;
}
.bug-row:hover {
  background: var(--hover);
}
button {
  overflow-wrap: anywhere;
  white-space: normal;
  text-align: left;
}
small {
  display: block;
  color: var(--muted);
  margin-top: 4px;
}
</style>
