<script setup lang="ts">
import { usePrMessages } from '../../composables/use-pr-messages'
import { usePrChange } from '../../composables/use-pr-change'
import { usePullRequestsStore } from '../../stores/pull-requests'
import PrProblem from './PrProblem.vue'
import { computed, ref } from 'vue'
import { active } from '../../pull-requests/list'
import { featureNamesOf } from '../../../../shared/pull-request-features'
import type { PullRequest } from '../../../../shared/pull-requests'
const props = defineProps<{ pr: PullRequest }>()
const store = usePullRequestsStore()
const { problem, change } = usePrChange()
const t = usePrMessages()
const m = computed(() => t.value.pullRequests)
/** Die Liste der Plattform kürzt; die Details bringen den vollen Text. */
const description = computed(() => (props.pr.local ? undefined : store.inspection?.description) ?? props.pr.description)
const editing = ref(false)
const source = ref('')
const title = ref('')
const tickets = ref('')
const features = ref('')
const busy = computed(() => store.saving || store.loading)
function edit() {
  title.value = props.pr.title
  source.value = props.pr.description
  tickets.value = props.pr.tickets.join('\n')
  features.value = assigned().join('\n')
  editing.value = true
}
/** Was im Datensatz steht, sonst die Bereiche der Tickets: So sieht man, was gilt, bevor man es festlegt. */
const assigned = () => props.pr.features ?? featureNamesOf(props.pr.tickets)
const lines = (text: string) => [
  ...new Set(
    text
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)
  )
]
async function save() {
  const chosen = lines(features.value)
  if (
    await change({
      kind: 'edit',
      id: props.pr.id,
      title: title.value.trim(),
      description: source.value,
      tickets: lines(tickets.value),
      ...(chosen.join('\n') !== assigned().join('\n') && { features: chosen })
    })
  )
    editing.value = false
}
</script>
<template>
  <div class="pr-row">
    <h2>{{ m.description }}</h2>
    <button v-if="pr.local && active(pr) && !editing" class="button quiet" @click="edit">{{ m.change }}</button>
  </div>
  <form v-if="editing" @submit.prevent="save">
    <label>{{ m.name }}<input required maxlength="512" v-model="title" /></label>
    <label>{{ m.description }}<textarea rows="8" maxlength="100000" v-model="source" /></label>
    <label>{{ m.tickets }}<textarea rows="3" v-model="tickets" /></label>
    <label>{{ m.features }}<textarea rows="2" v-model="features" /></label>
    <button class="button primary" :disabled="busy || !title.trim()">{{ m.save }}</button>
    <button type="button" class="button" @click="editing = false">{{ m.cancel }}</button>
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
