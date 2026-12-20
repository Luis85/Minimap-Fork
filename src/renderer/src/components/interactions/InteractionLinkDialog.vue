<script setup lang="ts">
/**
 * „Mit Ticket oder Feature verknüpfen“ für eine Entscheidung (agent-driven-interactions/19, Q44): je laufendem
 * Feature das Feature selbst und seine offenen Tickets, ohne die, mit denen sie schon verknüpft ist
 * (`linkChoices`). Ein Klick verknüpft; Strg+Enter im Filter nimmt den ersten Treffer. Gespeichert wird in den
 * App-Daten, nie im Ticket.
 */
import { computed, ref } from 'vue'
import type { FrameItem } from '../../../../shared/interactions/frame'
import type { InteractionLink, LinkTarget } from '../../../../shared/interactions/links'
import { useMessages } from '../../composables/use-i18n'
import { linkChoices } from '../../interactions/board-links'
import { useInteractionLinksStore } from '../../stores/interaction-links'
import { useWorkflowStateStore } from '../../stores/workflow-state'
import { anyLinkable, firstLinkable } from '../../workflow/link-ticket'
import WorkflowDialog from '../workflow/WorkflowDialog.vue'

const props = defineProps<{ item: FrameItem; links: readonly InteractionLink[] }>()
const emit = defineEmits<{ close: [] }>()

const t = useMessages()
const board = useWorkflowStateStore()
const store = useInteractionLinksStore()
const query = ref('')

const groups = computed(() => linkChoices(board.features, board.tickets, props.links, query.value))
const anyOpen = computed(() => anyLinkable(board.features))

async function link(target: LinkTarget): Promise<void> {
  if (await store.set(props.item.interactionId, target, true)) emit('close')
}

function linkFirst(): void {
  const first = firstLinkable(groups.value)
  if (first?.kind === 'feature') void link({ kind: 'feature', feature: first.id })
  else if (first) void link({ kind: 'ticket', path: first.path })
}
</script>

<template>
  <WorkflowDialog
    :title="t.interactions.links.pickTitle"
    :busy="store.saving !== undefined"
    @close="emit('close')"
    @submit="linkFirst"
  >
    <input
      v-if="anyOpen"
      v-model="query"
      type="text"
      class="filter"
      autocomplete="off"
      :aria-label="t.workflow.links.filter"
      :placeholder="t.workflow.links.filter"
      autofocus
    />
    <p v-if="!anyOpen" class="empty">{{ t.workflow.links.none }}</p>
    <p v-else-if="!groups.length" class="empty">{{ t.workflow.links.noMatch(query.trim()) }}</p>
    <p v-if="store.failed === item.interactionId" class="empty" role="status">{{ t.interactions.links.failed }}</p>
    <section
      v-for="group in groups"
      :key="group.feature.id"
      class="group"
      :aria-labelledby="`decision-link-${group.feature.id}`"
    >
      <h2 :id="`decision-link-${group.feature.id}`">
        <button
          v-if="group.offerFeature"
          type="button"
          class="pick feature"
          :disabled="store.saving !== undefined"
          @click="link({ kind: 'feature', feature: group.feature.id })"
        >
          <span class="title truncate">{{ group.feature.title }}</span>
        </button>
        <span v-else class="feature-title">{{ group.feature.title }}</span>
      </h2>
      <ul>
        <li v-for="ticket in group.tickets" :key="ticket.path">
          <button
            type="button"
            class="pick"
            :disabled="store.saving !== undefined"
            @click="link({ kind: 'ticket', path: ticket.path })"
          >
            <span class="number">#{{ ticket.number }}</span>
            <span class="title truncate">{{ ticket.title }}</span>
          </button>
        </li>
      </ul>
    </section>
    <template #actions="{ keys }">
      <button type="button" class="button quiet" @click="emit('close')">
        {{ t.interactions.links.cancel }} <kbd>{{ keys.cancel }}</kbd>
      </button>
    </template>
  </WorkflowDialog>
</template>

<style scoped>
.filter {
  width: 100%;
}

.empty {
  margin: 0;
  color: var(--muted);
}

.group h2 {
  margin: 0 0 4px;
  color: var(--muted);
  font-size: var(--text-s);
  font-weight: 600;
}

ul {
  display: flex;
  flex-direction: column;
  margin: 0;
  padding: 0;
  list-style: none;
}

.pick {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr);
  align-items: baseline;
  gap: 8px;
  width: 100%;
  min-height: 32px;
  padding: 5px 8px;
  font: inherit;
  color: var(--text);
  text-align: left;
  background: none;
  border: 1px solid transparent;
  border-radius: var(--radius-m);
  cursor: pointer;
}

.pick:hover:not(:disabled) {
  background: var(--inset);
  border-color: var(--line);
}

.pick:focus-visible {
  outline-offset: -2px;
}

.pick:disabled {
  opacity: 0.5;
  cursor: default;
}

.number {
  color: var(--muted);
  font-variant-numeric: tabular-nums;
}

.pick.feature {
  grid-template-columns: minmax(0, 1fr);
  font-weight: 600;
}

.feature-title {
  display: block;
  padding: 0 9px;
}
</style>
