<script setup lang="ts">
/**
 * Der Reiter „Freigabe“ (D18, D23): die Kriterien mit Stand und Summe. An einem offenen Release lassen sie sich ohne
 * Ticket abhaken, hinzufügen und entfernen; das sammelt `release-edits`, „Speichern …“ im Kopf zeigt den Diff (D8).
 */
import { computed, nextTick, useTemplateRef } from 'vue'
import { withDone, withoutCriterion } from '../../../../../shared/releases/criteria'
import { isOpenRelease, type ReleaseCriterion } from '../../../../../shared/releases/model'
import { useMessages } from '../../../composables/use-i18n'
import { useReleaseEditsStore } from '../../../stores/release-edits'
import { useWorkflowDialogsStore } from '../../../stores/workflow-dialogs'
import type { CriteriaView } from '../../../workflow/release-criteria'
import type { ShownRelease } from '../../../workflow/releases-view'
import CriterionRow from './CriterionRow.vue'
import ProgressBar from './ProgressBar.vue'

const props = defineProps<{ entry: ShownRelease; view: CriteriaView }>()

const edits = useReleaseEditsStore()
const dialogs = useWorkflowDialogsStore()
const t = useMessages()
const words = computed(() => t.value.workflow.releases.criteria)
const editable = computed(() => isOpenRelease(props.entry.release))

const list = useTemplateRef('list')
const addButton = useTemplateRef('addButton')

function change(step: (criteria: readonly ReleaseCriterion[]) => ReleaseCriterion[]): void {
  const { fileName, release } = props.entry
  edits.editCriteria(fileName, step(edits.criteriaOf(fileName, release)), release)
}

/** Danach geht der Fokus auf das Kriterium, das nachrückt, sonst auf das letzte oder „Kriterium hinzufügen …“. */
async function remove(at: number): Promise<void> {
  change((criteria) => withoutCriterion(criteria, at))
  await nextTick()
  const buttons = list.value?.querySelectorAll<HTMLElement>('button') ?? []
  const next = buttons[Math.min(at, buttons.length - 1)] ?? addButton.value
  next?.focus()
}

const add = (): void => void dialogs.show({ kind: 'add-criterion', fileName: props.entry.fileName })
</script>

<template>
  <div class="release-criteria">
    <template v-if="view.rows.length">
      <ProgressBar class="sum-bar" :done="view.met" :total="view.rows.length" />
      <p class="sum">{{ words.sum(view.met, view.rows.length) }}</p>
      <ul ref="list" class="rows">
        <li v-for="(row, at) in view.rows" :key="at">
          <CriterionRow
            :row="row"
            :editable="editable"
            @tick="(done) => change((criteria) => withDone(criteria, at, done))"
            @remove="remove(at)"
          />
        </li>
      </ul>
    </template>
    <p v-else class="none">{{ words.none }}</p>
    <button v-if="editable" ref="addButton" type="button" class="button" @click="add">{{ words.add }} …</button>
  </div>
</template>

<style scoped>
.release-criteria {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 8px;
  max-width: 860px;
}

.sum-bar {
  width: min(100%, 520px);
}

.sum,
.none {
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
