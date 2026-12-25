<script setup lang="ts">
/**
 * Der Reiter „Meldungen“ eines veröffentlichten Releases (D21, D27): was danach zu ihm gemeldet wurde, mit Typ und
 * Stand. „Meldung zuordnen …“ und das Entfernen zeigen erst den Diff (D8); von selbst kommt nichts dazu.
 */
import { computed, useTemplateRef, watch } from 'vue'
import { useMessages } from '../../../composables/use-i18n'
import { useWorkflowDialogsStore } from '../../../stores/workflow-dialogs'
import type { FollowUpsView } from '../../../workflow/release-follow-ups'
import FollowUpRow from './FollowUpRow.vue'

const props = defineProps<{ fileName: string; view: FollowUpsView }>()

const dialogs = useWorkflowDialogsStore()
const t = useMessages()
const words = computed(() => t.value.workflow.releases)

const list = useTemplateRef('list')
const addButton = useTemplateRef('addButton')

const assign = (): void => void dialogs.show({ kind: 'assign-follow-up', fileName: props.fileName })

/** Die Meldung, deren Entfernen gerade im Dialog steht, mit ihrer Stelle in der Liste. */
let removing: { ticket: string; at: number } | undefined
function remove(ticket: string, at: number): void {
  removing = { ticket, at }
  dialogs.show({ kind: 'remove-follow-up', fileName: props.fileName, ticket })
}

// Mit der Zeile verschwindet der Knopf, der den Fokus zurückbekäme. Der neue Stand der Datei kommt vor oder nach dem
// Schließen des Dialogs; danach geht der Fokus auf die Meldung, die nachrückt, sonst auf „Meldung zuordnen …“.
watch(
  [() => props.view.rows, () => dialogs.current],
  ([rows, dialog]) => {
    if (!removing || dialog || rows.some(({ id }) => id === removing?.ticket)) return
    const buttons = list.value?.querySelectorAll<HTMLElement>('button') ?? []
    const next = buttons[Math.min(removing.at, buttons.length - 1)] ?? addButton.value
    removing = undefined
    if (document.activeElement === document.body) next?.focus()
  },
  { flush: 'post' }
)
</script>

<template>
  <div class="release-follow-ups">
    <template v-if="view.rows.length">
      <p class="sum">{{ words.followUps.sum(view.open, view.rows.length) }}</p>
      <ul ref="list" class="rows">
        <li v-for="(row, at) in view.rows" :key="row.id">
          <FollowUpRow :row="row" @remove="remove(row.id, at)" />
        </li>
      </ul>
    </template>
    <p v-else class="sum none">{{ words.followUps.none }}</p>
    <button ref="addButton" type="button" class="button" @click="assign">{{ words.followUps.assign }} …</button>
  </div>
</template>

<style scoped>
.release-follow-ups {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 8px;
  max-width: 860px;
}

.sum {
  margin: 0;
  font-variant-numeric: tabular-nums;
}

.none {
  color: var(--muted);
}

.rows {
  align-self: stretch;
  margin: 0;
  padding: 0;
  list-style: none;
  border: 1px solid var(--line);
  border-radius: var(--radius-m);
}

.rows > li + li {
  border-top: 1px solid var(--line);
}
</style>
