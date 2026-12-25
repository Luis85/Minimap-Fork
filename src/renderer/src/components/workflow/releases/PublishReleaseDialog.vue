<script setup lang="ts">
/**
 * „Veröffentlichen …“ auf der Seite eines offenen Releases (releases/05, D9): das Datum und je nicht erledigtem Ticket
 * ein anderes offenes Release oder „Weglassen“, dann der Diff aller betroffenen Dateien. Schreibt nur Release-Dateien
 * und startet nichts (D25). Die Änderungen beziehen sich immer auf den gelesenen Stand; braucht ein neuer Stand eine
 * Wahl, die noch keiner getroffen hat, steht wieder die Auswahl da.
 */
import { computed, ref, shallowRef, useTemplateRef, watch } from 'vue'
import type { ReleaseChange } from '../../../../../shared/releases/change'
import { plannable } from '../../../../../shared/releases/planning'
import { publishChanges, publishTargets, unfinishedTickets } from '../../../../../shared/releases/publish'
import { releaseProgress, ticketEntry } from '../../../../../shared/releases/scope'
import { isReleaseDay } from '../../../../../shared/releases/values'
import { versionOfFile } from '../../../../../shared/releases/version'
import { useMessages } from '../../../composables/use-i18n'
import { useReleaseSource } from '../../../composables/use-release-source'
import { useToday } from '../../../composables/use-today'
import { useReleasesStore } from '../../../stores/releases'
import { ticketReference, ticketWord } from '../../../workflow/releases-view'
import WorkflowDialog from '../WorkflowDialog.vue'
import PublishTickets from './PublishTickets.vue'
import ReleaseDiffDialog from './ReleaseDiffDialog.vue'
import ReleaseProgress from './ReleaseProgress.vue'

const props = defineProps<{ fileName: string }>()
const emit = defineEmits<{ close: [] }>()

const releases = useReleasesStore()
const source = useReleaseSource()
const t = useMessages()
const words = computed(() => t.value.workflow.releases)

const files = computed(() => releases.folder?.files ?? [])
const release = computed(() => plannable(releases.fileOf(props.fileName))?.release)
const title = computed(() => words.value.publish.title(versionOfFile(props.fileName)))
const progress = computed(() => release.value && source.value && releaseProgress(release.value, source.value))
const empty = computed(() =>
  release.value?.scope.length ? t.value.workflow.features.noTickets : words.value.common.noScope
)

const targets = computed(() => publishTargets(files.value, props.fileName))
/** Je Ticket `<bereich>/NN` die gewählte Datei; `null`: weglassen. Ohne Wahl gilt das erste andere Release. */
const choices = shallowRef<ReadonlyMap<string, string | null>>(new Map())
function targetOf(id: string): string | null {
  const chosen = choices.value.get(id)
  if (chosen === null || targets.value.some(({ fileName }) => fileName === chosen)) return chosen ?? null
  return targets.value[0]?.fileName ?? null
}
const rows = computed(() => {
  const board = source.value
  if (!release.value || !board) return []
  return unfinishedTickets(release.value, board).map((ticket) => {
    const { id } = ticketEntry(ticket)
    const [reference, state] = [ticketReference(ticket, board), ticketWord(ticket, board)]
    return { path: ticket.path, id, reference, title: ticket.title, state, target: targetOf(id) }
  })
})
const choose = (id: string, target: string | null): void =>
  void (choices.value = new Map(choices.value).set(id, target))
const chooseAll = (target: string | null): void =>
  void (choices.value = new Map(rows.value.map(({ id }) => [id, target])))

const date = ref(useToday().value)
/** Ein halb getipptes Datum: Das Feld meldet dann `''`, als wäre es geleert. */
const unfinished = ref(false)
const dateField = useTemplateRef('dateField')
function readDate(): void {
  if (!dateField.value) return
  unfinished.value = dateField.value.validity.badInput
  date.value = dateField.value.value
}
const validDate = computed(() => !unfinished.value && isReleaseDay(date.value))
const ready = computed(() => !!release.value && !!source.value && validDate.value)

/** Dieselbe Liste, solange sich an den Dateien nichts anderes ergibt: Das Board meldet sich auch ohne Änderung neu. */
const changes = computed<readonly ReleaseChange[]>((before) => {
  const publication = { fileName: props.fileName, releaseDate: date.value, targets: choices.value }
  const next = source.value ? publishChanges(files.value, publication, source.value) : []
  return before && JSON.stringify(before) === JSON.stringify(next) ? before : next
})

/** Ob der Diff zu sehen ist, sonst die Auswahl. */
const reviewing = ref(false)
function showDiff(): void {
  readDate()
  if (!ready.value) return
  choices.value = new Map(rows.value.map(({ id, target }) => [id, target]))
  reviewing.value = true
}
watch(
  () => rows.value.some(({ id, target }) => choices.value.get(id) !== target),
  (undecided) => {
    if (undecided) reviewing.value = false
  }
)
</script>

<template>
  <ReleaseDiffDialog
    v-if="reviewing"
    :changes="changes"
    :title="title"
    :confirm="words.publish.confirm"
    back
    @back="reviewing = false"
    @close="emit('close')"
  />
  <WorkflowDialog v-else :title="title" wide return-focus @close="emit('close')" @submit="showDiff">
    <ReleaseProgress v-if="progress" :progress="progress" :empty="empty" />
    <label class="field">
      <span class="caption">{{ words.fields.release_date }}</span>
      <input
        ref="dateField"
        type="date"
        required
        autofocus
        :value="date"
        :aria-invalid="!validDate"
        :aria-describedby="validDate ? undefined : 'publish-date-problem'"
        @input="readDate"
        @blur="readDate"
      />
    </label>
    <p v-if="!validDate" id="publish-date-problem" class="error" role="alert">
      {{ words.problems.invalidFields(words.fields.release_date) }}
    </p>
    <PublishTickets v-if="rows.length" :rows="rows" :targets="targets" @choose="choose" @choose-all="chooseAll" />
    <template #actions="{ keys }">
      <button type="button" class="button quiet" @click="emit('close')">
        {{ t.workflow.cancel }} <kbd>{{ keys.cancel }}</kbd>
      </button>
      <button type="submit" class="button primary" :disabled="!ready">
        {{ words.publish.open }} <kbd>{{ keys.submit }}</kbd>
      </button>
    </template>
  </WorkflowDialog>
</template>
