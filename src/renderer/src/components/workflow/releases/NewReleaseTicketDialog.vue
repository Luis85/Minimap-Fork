<script setup lang="ts">
/**
 * „Neues Ticket …“ auf der Bahn eines Releases (releases/09, D17): Titel, Typ und ein Feature oder keins, dazu die Datei,
 * die entsteht. Das Ticket entsteht sofort; in den Umfang kommt es als gesammelte Änderung (`planCreated`, D16).
 */
import { computed, ref } from 'vue'
import { useMessages } from '../../../composables/use-i18n'
import { useTicketWrite } from '../../../composables/use-ticket-create'
import { useReleasePlanningStore } from '../../../stores/release-planning'
import { useWorkflowStateStore } from '../../../stores/workflow-state'
import { useWorkflowWritesStore } from '../../../stores/workflow-writes'
import { newTicketFolder, ticketResultPath } from '../../../workflow/new-ticket-form'
import NewTicketTitle from '../NewTicketTitle.vue'
import NewTicketType from '../NewTicketType.vue'
import WorkflowDialog from '../WorkflowDialog.vue'

const props = defineProps<{ fileName: string }>()
const emit = defineEmits<{ close: [] }>()

const board = useWorkflowStateStore()
const planning = useReleasePlanningStore()
const writes = useWorkflowWritesStore()
const t = useMessages()

const title = ref('')
const type = ref('task')
/** Der Ordnername; `null`: ohne Feature. */
const feature = ref<string | null>(null)
/** Eingestellte nehmen nichts Neues auf; „Ohne Feature“ ist die erste Wahl. */
const features = computed(() => board.features.filter(({ sunset, withoutFeature }) => !sunset && !withoutFeature))
const result = computed(() => {
  const words = t.value.workflow.requirementsImport
  const folder = newTicketFolder(board.features, feature.value, board.snapshot?.root ?? '', words.withoutFeature)
  const numbers = board.ticketsOf(folder.id).map(({ number }) => number)
  return ticketResultPath(folder.path, numbers, title.value)
})
const ready = computed(() => !!title.value.trim())
const { busy, problem, create } = useTicketWrite(
  {
    bug: false,
    feature: () => feature.value,
    fields: () => ({ title: title.value, type: type.value, description: '', actual: '', expected: '', steps: '' }),
    images: () => [],
    ready: () => ready.value
  },
  (request) => writes.writeTicket(request)
)
const submit = (): Promise<void> =>
  create((path) => {
    planning.planCreated(path, props.fileName)
    emit('close')
  })
</script>

<template>
  <WorkflowDialog
    :title="t.workflow.releases.newTicketIn(fileName.replace(/\.md$/, ''))"
    :busy="busy"
    @close="emit('close')"
    @submit="submit"
  >
    <NewTicketTitle v-model="title" :result="result">
      <NewTicketType v-model="type" />
      <label class="field">
        <span class="caption">{{ t.workflow.releases.kind.feature }}</span>
        <select v-model="feature">
          <option :value="null">{{ t.workflow.requirementsImport.withoutFeature }}</option>
          <option v-for="one in features" :key="one.id" :value="one.id">{{ one.title }}</option>
        </select>
      </label>
    </NewTicketTitle>
    <p v-if="problem" class="error" role="alert">{{ problem }}</p>
    <template #actions="{ keys }">
      <button type="button" class="button quiet" :disabled="busy" @click="emit('close')">
        {{ t.workflow.cancel }} <kbd>{{ keys.cancel }}</kbd>
      </button>
      <button type="submit" class="button primary" :disabled="busy || !ready">
        {{ busy ? t.workflow.newTicket.busy : t.workflow.newTicket.create }} <kbd v-if="!busy">{{ keys.submit }}</kbd>
      </button>
    </template>
  </WorkflowDialog>
</template>
