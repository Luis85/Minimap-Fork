<script setup lang="ts">
/**
 * „Anforderungen importieren“ (workflow-board/61, Spec Entscheidungen 3, 4, 10, 12): Quelle wählen, Felder, Typen und
 * Status zuordnen, Vorschau, dann schreiben und das Ergebnis. Alles kommt als View-Model (`ImportDialogView`), jede
 * Wahl geht als Ereignis zurück. Je Schritt ist genau ein Knopf hell: „Vorschau“, dann „Importieren“, dann „Zum
 * Feature Backlog“. „Importieren“ geht erst mit frischer Vorschau, die etwas zu schreiben hat.
 */
import { computed, nextTick, useTemplateRef, watch } from 'vue'
import type { TriageStatus } from '@src/shared/workflow/model'
import { useMessages } from '@src/renderer/src/composables/use-i18n'
import DialogCancelButton from '@src/renderer/src/components/workflow/DialogCancelButton.vue'
import WorkflowDialog from '@src/renderer/src/components/workflow/WorkflowDialog.vue'
import ImportFields from './ImportFields.vue'
import ImportPreview from './ImportPreview.vue'
import ImportResult from './ImportResult.vue'
import ImportSource from './ImportSource.vue'
import ImportStatuses from './ImportStatuses.vue'
import ImportTypes from './ImportTypes.vue'
import {
  canImport,
  canPreview,
  type FieldNames,
  type ImportDialogView,
  type ProblemKind,
  type TicketType,
  type TypeTarget
} from './modell'
import './import-dialog.css'

const props = defineProps<{ view: ImportDialogView }>()
const emit = defineEmits<{
  close: []
  choose: []
  field: [key: keyof FieldNames, value: string]
  fields: [open: boolean]
  target: [key: string, target: TypeTarget]
  kind: [key: string, kind: TicketType]
  status: [value: string, status: TriageStatus]
  preview: []
  start: []
  problem: [kind: ProblemKind, open: boolean]
  backlog: []
}>()
const t = useMessages()
const words = computed(() => t.value.workflow.requirementsImport)

const phase = computed(() => props.view.phase)
const writing = computed(() => (phase.value.kind === 'writing' ? phase.value : null))
const result = computed(() => (phase.value.kind === 'done' ? phase.value : null))
/** Abschnitte erst, wenn gelesen ist und es Dateien gibt. */
const scan = computed(() => (props.view.scan?.files ? props.view.scan : null))
const previewReady = computed(() => canPreview(props.view))
const importReady = computed(() => canImport(props.view))

/** Der eine Knopf zum Bestätigen: „Vorschau“, dann „Importieren“, dann „Zum Feature Backlog“; dasselbe Element. */
const submitLabel = computed(() =>
  result.value ? words.value.result.toBacklog : props.view.preview ? words.value.submit : words.value.preview.compute
)
const submitReady = computed(() => !!result.value || importReady.value || previewReady.value)
const submitLight = computed(() => !!result.value || !!props.view.preview || previewReady.value)
const submitButton = useTemplateRef('submitButton')

// Nach dem Lesen und nach dem Schreiben war der Knopf mit dem Fokus gesperrt: Der Fokus geht auf den hellen Knopf,
// damit Strg/Cmd+Enter und Esc im Dialog bleiben.
watch(
  () => props.view.phase.kind,
  async (now, before) => {
    if (now !== 'done' && !(now === 'mapping' && before === 'reading')) return
    await nextTick()
    submitButton.value?.focus()
  }
)

/** Strg/Cmd+Enter und der helle Knopf: was gerade dran ist. */
function submit(): void {
  if (result.value) emit('backlog')
  else if (importReady.value) emit('start')
  else if (previewReady.value) emit('preview')
}
</script>

<template>
  <WorkflowDialog
    class="import-dialog"
    wide
    :title="words.title"
    :busy="!!writing"
    @close="emit('close')"
    @submit="submit"
  >
    <ImportSource
      :path="view.path"
      :files="view.scan?.files ?? null"
      :reading="phase.kind === 'reading'"
      :disabled="!!writing || !!result"
      @choose="emit('choose')"
    />
    <ImportResult v-if="result" :result="result" />
    <fieldset v-else-if="scan" class="import-sections" :disabled="!!writing">
      <ImportFields
        :fields="view.choices.fields"
        :open="view.fieldsOpen"
        @field="(key, value) => emit('field', key, value)"
        @toggle="emit('fields', $event)"
      />
      <ImportTypes
        :types="scan.types"
        :choices="view.choices.types"
        @target="(key, target) => emit('target', key, target)"
        @kind="(key, kind) => emit('kind', key, kind)"
      />
      <ImportStatuses
        :statuses="scan.statuses"
        :choices="view.choices.statuses"
        @status="(value, status) => emit('status', value, status)"
      />
      <ImportPreview
        v-if="view.preview"
        :preview="view.preview"
        :open-problems="view.openProblems"
        @problem="(kind, open) => emit('problem', kind, open)"
      />
    </fieldset>
    <template #actions="{ keys }">
      <p v-if="writing" class="dialog-note import-progress" role="status">
        <progress :value="writing.done" :max="writing.total"></progress>
        {{ words.writing(writing.done, writing.total) }}
      </p>
      <DialogCancelButton v-if="!result" :shortcut="keys.cancel" :disabled="!!writing" @click="emit('close')" />
      <button
        ref="submitButton"
        type="submit"
        :autofocus="!!result"
        class="button"
        :class="{ primary: submitLight }"
        :disabled="!submitReady"
      >
        {{ submitLabel }} <kbd v-if="submitReady">{{ keys.submit }}</kbd>
      </button>
      <button v-if="!view.preview && !result" type="button" class="button" disabled>{{ words.submit }}</button>
    </template>
  </WorkflowDialog>
</template>
