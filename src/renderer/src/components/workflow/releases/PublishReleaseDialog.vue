<script setup lang="ts">
/**
 * „Veröffentlichen …“ auf der Seite eines offenen Releases (releases/05, D9): das Datum und je nicht erledigtem Ticket
 * ein anderes offenes Release oder „Weglassen“, dann der Diff aller betroffenen Dateien. Schreibt nur Release-Dateien
 * und startet nichts (D25). Die Änderungen beziehen sich immer auf den gelesenen Stand; braucht ein neuer Stand eine
 * Wahl, die noch keiner getroffen hat, steht wieder die Auswahl da.
 */
import { computed, ref, shallowRef, useTemplateRef, watch } from 'vue'
import { publishChanges, publishTargets, unfinishedTickets } from '../../../../../shared/releases/publish'
import { isReleaseDay } from '../../../../../shared/releases/read'
import { releaseProgress, ticketEntry } from '../../../../../shared/releases/scope'
import { useMessages } from '../../../composables/use-i18n'
import { useReleaseSource } from '../../../composables/use-release-source'
import { useToday } from '../../../composables/use-today'
import { useReleasesStore, type ReleaseChangeInput } from '../../../stores/releases'
import { ticketReference, ticketWord } from '../../../workflow/releases-view'
import WorkflowDialog from '../WorkflowDialog.vue'
import ReleaseDiffDialog from './ReleaseDiffDialog.vue'
import ReleaseProgress from './ReleaseProgress.vue'
import ScopeRow from './ScopeRow.vue'
import ScopeTicketState from './ScopeTicketState.vue'

const props = defineProps<{ fileName: string }>()
const emit = defineEmits<{ close: [] }>()

const releases = useReleasesStore()
const source = useReleaseSource()
const t = useMessages()
const words = computed(() => t.value.workflow.releases)

const files = computed(() => releases.folder?.files ?? [])
const release = computed(() => releases.lists.open.find((one) => one.fileName === props.fileName)?.release)
const title = computed(() => words.value.publish.title(props.fileName.replace(/\.md$/, '')))
const progress = computed(() => release.value && source.value && releaseProgress(release.value, source.value))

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
    const [reference, state] = [ticketReference(ticket), ticketWord(ticket, board)]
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
const ready = computed(() => !!release.value && !!source.value && !unfinished.value && isReleaseDay(date.value))

/** Dieselbe Liste, solange sich an den Dateien nichts anderes ergibt: Das Board meldet sich auch ohne Änderung neu. */
const changes = computed<readonly ReleaseChangeInput[]>((before) => {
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
  <WorkflowDialog v-else :title="title" wide @close="emit('close')" @submit="showDiff">
    <ReleaseProgress
      v-if="progress"
      :progress="progress"
      :empty="release?.scope.length ? words.noTickets : words.noScope"
    />
    <label class="field">
      <span class="caption">{{ words.page.released }}</span>
      <input
        ref="dateField"
        type="date"
        required
        autofocus
        :value="date"
        :aria-invalid="unfinished || !isReleaseDay(date)"
        @input="readDate"
        @blur="readDate"
      />
    </label>
    <section v-if="rows.length" class="unfinished" aria-labelledby="publish-unfinished">
      <h2 id="publish-unfinished">{{ words.publish.unfinished(rows.length) }}</h2>
      <div v-if="rows.length > 1" class="all" role="group" :aria-label="words.publish.all">
        <span aria-hidden="true">{{ words.publish.all }}</span>
        <button
          v-for="{ fileName: target, version } in targets"
          :key="target"
          type="button"
          class="button small"
          @click="chooseAll(target)"
        >
          {{ words.planning.moveTo(version) }}
        </button>
        <button type="button" class="button small" @click="chooseAll(null)">{{ words.publish.drop }}</button>
      </div>
      <ul>
        <li v-for="row in rows" :key="row.path">
          <ScopeRow :reference="row.reference" :title="row.title">
            <ScopeTicketState :state="row.state" />
            <select
              :value="row.target ?? ''"
              :aria-label="`${row.reference} ${row.title}`"
              @change="choose(row.id, ($event.target as HTMLSelectElement).value || null)"
            >
              <option v-for="{ fileName: target, version } in targets" :key="target" :value="target">
                {{ words.planning.moveTo(version) }}
              </option>
              <option value="">{{ words.publish.drop }}</option>
            </select>
          </ScopeRow>
        </li>
      </ul>
    </section>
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

<style scoped>
.unfinished {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.all {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
  color: var(--muted);
  font-size: var(--text-s);
}

.unfinished ul {
  margin: 0;
  padding: 0;
  list-style: none;
  border: 1px solid var(--line);
  border-radius: var(--radius-m);
}

.unfinished li + li {
  border-top: 1px solid var(--line);
}
</style>
