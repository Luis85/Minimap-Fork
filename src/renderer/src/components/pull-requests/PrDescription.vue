<script setup lang="ts">
import { usePrMessages } from '../../composables/use-pr-messages'
import { usePrChange } from '../../composables/use-pr-change'
import { usePullRequestsStore } from '../../stores/pull-requests'
import PrProblem from './PrProblem.vue'
import PrEditConflict from './PrEditConflict.vue'
import PrEditNotice from './PrEditNotice.vue'
import { computed } from 'vue'
import { focusNextEdit, usePrEdits } from '../../composables/use-pr-edits'
import { usePrEditsStore } from '../../stores/pr-edits'
import { entriesOf, type PrField } from '../../pull-requests/edits'
import { active } from '../../pull-requests/list'
import type { PullRequest } from '../../../../shared/pull-requests'
const props = defineProps<{ pr: PullRequest }>()
const store = usePullRequestsStore()
const { problem, change } = usePrChange()
const t = usePrMessages()
const m = computed(() => t.value.pullRequests)
/** Die Liste der Plattform kürzt; die Details bringen den vollen Text. */
const description = computed(() => (props.pr.local ? undefined : store.inspection?.description) ?? props.pr.description)
const busy = computed(() => store.saving || store.loading)
const fields = ['title', 'description', 'tickets'] as const
const drafts = usePrEditsStore()
const { value, input, save: saveEdits } = usePrEdits(() => props.pr, change)
const editing = computed(() => drafts.isOpen(props.pr.id))
const texts = computed(() => ({ title: value('title'), source: value('description'), tickets: value('tickets') }))
const type = (field: PrField, event: Event) =>
  input(field, (event.target as HTMLInputElement | HTMLTextAreaElement).value)
const cancel = () => drafts.drop(props.pr.id, fields)
async function save({ currentTarget }: Event) {
  const { id } = props.pr
  const { title, source, tickets } = texts.value
  const action = { kind: 'edit' as const, id, title: title.trim(), description: source, tickets: entriesOf(tickets) }
  const saved = await saveEdits(fields, action, currentTarget as Element)
  // Was während des Speicherns getippt wurde, hält das Formular offen.
  const edits = drafts.editsOf(id)
  if (saved && fields.every((field) => edits[field]?.to === edits[field]?.from)) drafts.drop(id, fields)
}
</script>
<template>
  <div class="pr-row">
    <h2>{{ m.description }}</h2>
    <button v-if="pr.local && active(pr) && !editing" class="button quiet" @click="drafts.open(pr, fields)">
      {{ m.change }}
    </button>
  </div>
  <form v-if="editing" @submit.prevent="save">
    <label>{{ m.name }}<input required maxlength="512" :value="texts.title" @input="type('title', $event)" /></label>
    <PrEditConflict :pr="pr" field="title" :label="m.name" @chosen="focusNextEdit" />
    <label
      >{{ m.description
      }}<textarea rows="8" maxlength="100000" :value="texts.source" @input="type('description', $event)" />
    </label>
    <PrEditConflict :pr="pr" field="description" :label="m.description" @chosen="focusNextEdit" />
    <label>{{ m.tickets }}<textarea rows="3" :value="texts.tickets" @input="type('tickets', $event)" /></label>
    <PrEditConflict :pr="pr" field="tickets" :label="m.tickets" @chosen="focusNextEdit" />
    <PrEditNotice :pr="pr" :fields="fields" />
    <button class="button primary" :disabled="busy || !texts.title.trim()">{{ m.save }}</button>
    <button type="button" class="button" @click="cancel">{{ m.cancel }}</button>
    <PrProblem :reason="problem" />
  </form>
  <p v-else class="description">{{ description || '–' }}</p>
</template>
<style scoped>
.description {
  white-space: pre-wrap;
}
form label,
form input,
form textarea {
  display: block;
  width: 100%;
  margin-bottom: 10px;
}
</style>
