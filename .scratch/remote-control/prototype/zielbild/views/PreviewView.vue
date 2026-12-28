<script setup lang="ts">
/** B9 spielt denselben Clickdummy mit eigenen Beispieldaten. Ein Auftrag kennt nur die Seite
 * und den Prüfschritt, niemals Eingaben in den ausprobierten Formularen. */
import { computed, onBeforeUnmount, ref, shallowRef, useTemplateRef } from 'vue'
import { inPreview, fileOf, portable } from '../edition-file'
import { flows } from '../flows'
import { viewIds } from '../map'
import BottomSheet from '../parts/BottomSheet.vue'
import NativeField from '../parts/NativeField.vue'
import PageEditor from '../parts/PageEditor.vue'
import ScreenTop from '../parts/ScreenTop.vue'
import { back, here, pullName, pullOf, s } from '../store'
import { anchorKey, edition, matches, latest, type Anchor, type Page } from '../studio-model'
import { locate, pageLabel, noteAt, recordTrial, reportFor } from '../studio'

const place = here.value
const pull = pullOf(place.id)!
const book = pull.studio!
const initial = place.preview ?? { page: book.last, version: latest(book).number }
const version = edition(book, initial.version)
const frame = useTemplateRef<HTMLIFrameElement>('frame')
const pages: Page[] = ['R0', ...viewIds.filter((id) => id !== 'B9')]
const paths = flows.filter((flow) => flow.id !== 'Studio')
const page = ref<Page>(initial.page)
const flow = ref(initial.flow ?? '')
const current = shallowRef<Anchor>()
const selected = shallowRef<Anchor>()
const choosing = ref(false)
const retry = ref(false)
const count = ref(0)
const file = shallowRef<ReturnType<typeof fileOf>>()
const html = computed(() => (portable && file.value ? file.value.html(true) : undefined))
const devPage = location.href.split('#')[0] + '#Vorschau'
const readOnly = computed(() => !version || !!place.preview?.readOnly || version !== latest(book) || pull.phase === 'done')
const trial = s.tickets.find((t) => t.id === place.preview?.trial && t.source?.pull === pull.id)
const report = reportFor(pull, place.preview?.report)
const recording = ref(false)
const proposal = computed(() => trial?.source?.draft)
let resume = !!report
function leaveNote() {
  if (!trial || !current.value || !frame.value) return
  if (noteAt(pull, trial, current.value, frame.value.clientWidth)) recording.value = true
}
function edit() {
  if (current.value) selected.value = current.value
}
const atReport = (point: Anchor) =>
  !!report && report.note.page === point.page && report.note.flow === point.flow && report.note.step === point.step
let timer: ReturnType<typeof setTimeout>
function launch() {
  if (!version || inPreview) return
  choosing.value = false
  retry.value = false
  current.value = undefined
  file.value = fileOf(version, page.value, flow.value)
  count.value++
  clearTimeout(timer)
  timer = setTimeout(() => {
    if (!current.value) retry.value = true
  }, 12000)
}
function message(event: MessageEvent) {
  if (
    !event.source ||
    event.source !== frame.value?.contentWindow ||
    event.data?.kind !== 'minimap:page' ||
    !version ||
    !pages.includes(event.data.page)
  )
    return
  clearTimeout(timer)
  retry.value = false
  const point: Anchor = { page: event.data.page }
  const path = paths.find((one) => one.id === event.data.flow)
  if (path && Number.isInteger(event.data.step) && path.steps[event.data.step - 1]) {
    point.flow = path.id
    point.step = event.data.step
  }
  current.value = point
  if (place.preview && (!report || atReport(point))) place.preview.loaded = true
  if (!readOnly.value) {
    book.last = point.page
    book.lastFlow = point.flow
    if (!version.decision && matches(version, point)) version.seen = point.page
    if (resume && atReport(point)) {
      resume = false
      edit()
    }
  }
}
function select() {
  if (current.value) page.value = current.value.page
  flow.value = ''
  choosing.value = true
}
window.addEventListener('message', message)
onBeforeUnmount(() => {
  window.removeEventListener('message', message)
  clearTimeout(timer)
})
launch()
</script>

<template>
  <ScreenTop :title="(current?.page ?? page) + ' · ' + (trial ? 'App ' : readOnly ? 'Stand ' : 'Fassung ') + initial.version">
    <span v-if="trial">Beispiel</span>
    <span v-else-if="readOnly">Nur lesen</span>
    <template #end>
      <UButton
        v-if="version && !inPreview"
        color="neutral"
        square
        icon="i-lucide-list-tree"
        variant="ghost"
        aria-label="Seite oder Ablauf wählen"
        @click="select"
      />
      <UButton v-if="trial && current" size="sm" variant="soft" :aria-label="proposal ? 'Notiz' : 'Feedback'" @click="leaveNote">
        <UIcon class="hidden max-[18rem]:inline-block size-5" name="i-lucide-message-square-plus" />
        <span class="max-[18rem]:hidden">{{ proposal ? 'Notiz' : 'Feedback' }}</span>
      </UButton>
      <UButton v-else-if="!readOnly && current" size="sm" variant="soft" aria-label="Bearbeiten" @click="edit">
        <UIcon class="hidden max-[18rem]:inline-block size-5" name="i-lucide-pencil-line" />
        <span class="max-[18rem]:hidden">Bearbeiten</span>
      </UButton>
    </template>
  </ScreenTop>
  <UEmpty
    v-if="inPreview || !version"
    variant="naked"
    title="Vorschau nicht verfügbar"
    :description="
      inPreview ? 'Du probierst schon eine Fassung aus. Wähle im Kopf eine andere Seite.' : 'Diese Fassung fehlt am PR.'
    "
    :actions="[{ label: 'Zum Ursprung', onClick: back }]"
  />
  <UEmpty
    v-else-if="retry"
    variant="naked"
    title="Vorschau lädt nicht"
    description="Deine Fassung bleibt am PR erhalten."
    :actions="[{ label: 'Erneut laden', onClick: launch }]"
  />
  <template v-else-if="file">
    <p v-if="!current" role="status" class="px-4 py-2 text-muted">Clickdummy wird geöffnet …</p>
    <p v-else-if="resume && report" class="px-4 py-2 text-sm text-muted">Zur Rückmeldung weiter bis {{ locate(report.note) }}.</p>
    <iframe
      ref="frame"
      :key="count"
      :title="'Clickdummy · ' + pullName(pull) + ' · Fassung ' + initial.version"
      :name="portable ? undefined : file.data"
      :sandbox="portable ? 'allow-scripts' : undefined"
      class="min-h-[360px] w-full flex-1 border-0 bg-default"
      :src="portable ? undefined : devPage"
      :srcdoc="html"
    />
  </template>
  <BottomSheet title="Seite oder Ablauf" v-model:open="choosing">
    <div class="grid gap-3">
      <p v-if="current" class="text-sm text-muted">{{ locate(current) }}</p>
      <NativeField
        label="Ablauf"
        v-model="flow"
        :items="[{ label: 'Einzelne Seite', value: '' }, ...paths.map((f) => ({ value: f.id, label: f.id + ' · ' + f.title }))]"
      />
      <NativeField
        v-if="!flow"
        label="Seite"
        v-model="page"
        :items="pages.map((id) => ({ value: id, label: id + ' · ' + pageLabel(id) }))"
      />
      <p class="text-sm text-muted">Öffnen startet mit frischen Beispieldaten. Deine Änderungen am Entwurf bleiben erhalten.</p>
      <UButton block @click="launch">{{ flow ? 'Ablauf starten' : 'Seite öffnen' }}</UButton>
      <UButton
        block
        variant="ghost"
        @click="
          choosing = false;
          frame?.contentWindow?.postMessage('minimap:options', '*')
        "
        >Prototyp und Lagen</UButton
      >
    </div>
  </BottomSheet>
  <BottomSheet :open="!!selected" title="Seite bearbeiten" @update:open="selected = undefined">
    <template v-if="selected">
      <PageEditor :pull="pull" :version="initial.version" :point="selected" :report="atReport(selected) ? report : undefined" />
    </template>
  </BottomSheet>
  <BottomSheet v-if="trial" v-model:open="recording" title="App-Beispiel prüfen">
    <div v-if="proposal" class="grid min-w-0 gap-3">
      <p class="text-sm text-muted">{{ locate(proposal) }} · Fassung {{ initial.version }} · {{ proposal.width }} px</p>
      <p v-if="current && anchorKey(current) !== anchorKey(proposal)" class="text-sm text-warning">
        Deine angefangene Notiz gehört weiter zu {{ locate(proposal) }}.
      </p>
      <p v-for="goal in trial.criteria" :key="goal.text" class="font-semibold wrap-anywhere">{{ goal.text }}</p>
      <NativeField
        label="Beobachtung"
        :rows="3"
        required
        v-model="proposal.observed"
        placeholder="Was hat geklappt, wo stockt es?"
      />
      <NativeField label="Verbesserungsidee" :rows="2" v-model="proposal.proposal" placeholder="Was soll sich ändern?" />
      <p class="text-sm text-muted">
        Bleibt am Beispielticket in diesem Tab. Erst ein eigener Auftrag geht an den Beispielagenten.
      </p>
      <UButton block :disabled="!proposal.observed.trim()" @click="recordTrial(pull, trial)">Am Ticket festhalten</UButton>
      <UButton
        v-if="trial.source"
        block
        variant="ghost"
        color="neutral"
        @click="
          recording = false;
          delete trial.source.draft
        "
        >Notiz verwerfen</UButton
      >
    </div>
  </BottomSheet>
</template>
