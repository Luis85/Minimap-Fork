<script setup lang="ts">
/** Ein Blatt pro Prüfschritt, die freie Schrittauswahl und die bearbeitbare Auswertung aller Wege. */
import { computed, nextTick, ref, useTemplateRef, watch } from 'vue'
import { copyText } from '../../../../src/renderer/src/phone/clipboard'
import { flows, type Flow } from './flows'
import { views } from './map'
import { inSetup } from './first-project'
import { here, s } from './store'
import OutcomeSample from './parts/OutcomeSample.vue'
import BottomSheet from './parts/BottomSheet.vue'
import {
  active,
  changes,
  clearReview,
  noteFor,
  finished,
  position,
  rating,
  ratingNames,
  reached,
  records,
  recovery,
  report,
  reviewed,
  volatile
} from './review'

const emit = defineEmits<{ run: [id: string]; restart: [] }>()
const open = ref(false)
const panel = ref<'task' | 'steps' | 'overview' | 'export'>('task')
const selected = ref<Flow>(flows[0]!)
const index = ref(0)
const step = computed(() => selected.value.steps[index.value]!)
const current = computed(() => selected.value.id === active.value?.id)
const achieved = computed(() => current.value && index.value < reached.value)
const next = computed(() => flows[flows.findIndex((one) => one.id === selected.value.id) + 1])
const editing = ref(false)
const title = computed(() => {
  if (panel.value === 'overview') return 'Auswertung'
  if (panel.value === 'export') return 'Notizen exportieren'
  const flow = selected.value
  return panel.value === 'task' && editing.value
    ? flow.id + ' · ' + (index.value + 1) + '/' + flow.steps.length + ' · ' + step.value.title
    : flow.id + ' · ' + flow.title
})
const entry = computed(() => noteFor(selected.value, index.value))
const tip = ref(false)
const filter = ref(false)
const visibleEntries = computed(() => (filter.value ? changes.value : records.value))
const markdown = computed(() => report(filter.value))
const confirmClear = ref(false)
const status = ref('')
const reportField = useTemplateRef<HTMLTextAreaElement>('reportField')
const top = useTemplateRef<HTMLElement>('top')
const fromOverview = ref(false)
const count = computed(() => records.value.filter(({ item }) => item.rating !== 'open').length)

function showTask(target = position.value, evaluate = false, flow = active.value, fromList = false) {
  if (!flow?.steps[target]) return
  selected.value = flow
  index.value = target
  fromOverview.value = fromList
  panel.value = 'task'
  tip.value = false
  editing.value = evaluate || fromList
  open.value = true
}

// Ein später Treffer kann eintreffen, während die Aufgabe offen ist. Beim Bewerten oder Blättern bleibt sie stehen.
watch(position, (next, previous) => {
  if (
    open.value &&
    current.value &&
    panel.value === 'task' &&
    !editing.value &&
    !fromOverview.value &&
    index.value === previous &&
    next > previous
  ) {
    showTask(next)
  }
})

function showOverview() {
  confirmClear.value = false
  panel.value = 'overview'
  if (!changes.value.length) filter.value = false
  open.value = true
}

function rate(value: 'good' | 'change') {
  entry.value.rating = entry.value.rating === value ? 'open' : value
  editing.value = true
}
function start(id: string) {
  open.value = false
  emit('run', id)
}
function resume() {
  open.value = false
  if (recovery.value?.kind === 'update') s.is.newVersion = true
  else if (recovery.value?.kind === 'restart') emit('restart')
}
function selectText() {
  reportField.value?.focus()
  reportField.value?.select()
}
async function copy() {
  if (await copyText(markdown.value)) status.value = 'Notizen kopiert.'
  else {
    selectText()
    status.value = 'Kopieren ist gesperrt. Kopiere den markierten Text von Hand.'
  }
}
function download() {
  const url = URL.createObjectURL(new Blob([markdown.value], { type: 'text/markdown;charset=utf-8' }))
  const link = document.createElement('a')
  link.download = filter.value ? 'remote-control-aenderungen.md' : 'remote-control-durchgang.md'
  link.href = url
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
watch(editing, async (on) => {
  if (!on || !open.value) return
  await nextTick()
  top.value?.scrollIntoView({ block: 'start' })
})
watch([panel, index, selected], async () => {
  status.value = ''
  if (!open.value) return
  await nextTick()
  top.value?.focus({ preventScroll: true })
  top.value?.scrollIntoView({ block: 'start' })
})
defineExpose({ showTask, showOverview })
</script>

<template>
  <BottomSheet v-model:open="open" :title="title" test-menu>
    <div ref="top" tabindex="-1" class="review grid gap-3 pt-2 pb-1 text-[length:var(--phone-text)] outline-none">
      <template v-if="panel === 'task'">
        <div class="flex flex-wrap items-center justify-between gap-x-2 text-sm text-muted">
          <UButton
            v-if="editing"
            variant="ghost"
            size="sm"
            class="-ml-2"
            :aria-expanded="tip"
            :trailing-icon="tip ? 'i-lucide-chevron-up' : 'i-lucide-chevron-down'"
            @click="tip = !tip"
          >
            {{ step.view }} · Aufgabe und Ergebnis
          </UButton>
          <span v-else>Schritt {{ index + 1 }} von {{ selected.steps.length }} · {{ step.view }}</span>
          <span v-if="achieved" class="flex items-center gap-1 font-semibold text-success"
            ><UIcon name="i-lucide-check" />Erreicht</span
          >
          <span v-else-if="!fromOverview && current && index === position" aria-current="step" class="text-primary">Aktuell</span>
        </div>
        <section v-if="!editing">
          <h3 class="text-lg font-bold text-highlighted">{{ step.title }}</h3>
          <p class="mt-1">{{ step.goal }}</p>
          <UButton
            size="sm"
            variant="ghost"
            class="-ml-2"
            :aria-expanded="tip"
            :trailing-icon="tip ? 'i-lucide-chevron-up' : 'i-lucide-chevron-down'"
            @click="tip = !tip"
            >{{ tip ? 'Tipp ausblenden' : 'Tipp anzeigen' }}</UButton
          >
          <p v-if="tip" class="mb-2 text-sm text-primary">{{ step.hint }}</p>
          <p v-if="achieved || tip" class="text-sm text-muted"><strong>Erwartet</strong> · {{ step.outcome }}</p>
        </section>

        <section v-else-if="tip" class="grid gap-1">
          <p>{{ step.goal }}</p>
          <p class="text-sm text-muted">{{ selected.question }}</p>
          <p class="text-sm text-muted"><strong>Erwartet</strong> · {{ step.outcome }}</p>
        </section>

        <div v-if="current && !fromOverview && !editing" class="grid gap-1">
          <p class="text-sm text-muted">
            Du bist bei {{ inSetup ? 'R0 · Einrichtung' : here.view + ' · ' + views[here.view].name }}
          </p>
          <p v-if="finished" class="font-semibold text-success">
            Ablauf geschafft · {{ reached }} von {{ selected.steps.length }} Zielen erreicht
          </p>
          <template v-else-if="index === position && recovery">
            <p class="text-warning">{{ recovery.message }}</p>
            <UButton block @click="resume">{{ recovery.label }}</UButton>
          </template>
          <OutcomeSample v-else-if="index === position && step.view === 'R7'" @received="open = false" />
          <UButton v-else-if="index === position" block @click="open = false">Weiter ausprobieren</UButton>
          <UButton v-else block variant="soft" @click="showTask()">Zur laufenden Aufgabe</UButton>
        </div>
        <fieldset v-if="editing || achieved || fromOverview" class="grid min-w-0 gap-2 border-t border-default pt-2">
          <legend class="pr-2 font-semibold">Wie lief der Schritt?</legend>
          <div class="grid grid-cols-2 gap-2">
            <UButton
              :color="entry.rating === 'good' ? 'success' : 'neutral'"
              :variant="entry.rating === 'good' ? 'soft' : 'outline'"
              :aria-pressed="entry.rating === 'good'"
              icon="i-lucide-check"
              @click="rate('good')"
              >Passt</UButton
            >
            <UButton
              :color="entry.rating === 'change' ? 'warning' : 'neutral'"
              :variant="entry.rating === 'change' ? 'soft' : 'outline'"
              :aria-pressed="entry.rating === 'change'"
              icon="i-lucide-pencil"
              @click="rate('change')"
              >Ändern</UButton
            >
          </div>
          <div v-if="editing || entry.observed || entry.proposal" class="grid gap-3">
            <UFormField label="Beobachtung" help="Nur Beispiele, keine privaten Angaben.">
              <UTextarea v-model="entry.observed" :rows="2" :maxlength="1500" placeholder="Was ist passiert?" />
            </UFormField>
            <UFormField label="Vorschlag">
              <UTextarea v-model="entry.proposal" :rows="2" :maxlength="1500" placeholder="Was soll sich ändern?" />
            </UFormField>
            <p class="text-sm text-muted" role="status">
              {{ volatile ? 'Nur auf dieser Seite. Vor dem Neuladen exportieren.' : 'In diesem Tab gespeichert. Kein Versand.' }}
            </p>
          </div>
        </fieldset>
        <UButton v-else block color="neutral" variant="outline" icon="i-lucide-pencil-line" @click="editing = true"
          >Schritt bewerten</UButton
        >

        <UButton v-if="editing && !fromOverview" block @click="open = false">Zurück zum Handy</UButton>
        <UButton v-if="fromOverview" block variant="soft" @click="showOverview">Zur Auswertung</UButton>
        <template v-else>
          <div class="flex items-center justify-between gap-1">
            <UButton
              square
              color="neutral"
              variant="outline"
              aria-label="Voriger Prüfschritt"
              :disabled="index === 0"
              icon="i-lucide-chevron-left"
              @click="showTask(index - 1)"
            />
            <UButton color="neutral" variant="ghost" @click="panel = 'steps'">Alle Schritte</UButton>
            <UButton
              square
              color="neutral"
              variant="outline"
              aria-label="Nächster Prüfschritt"
              :disabled="index === selected.steps.length - 1"
              icon="i-lucide-chevron-right"
              @click="showTask(index + 1)"
            />
          </div>
          <UButton v-if="finished && next" block trailing-icon="i-lucide-arrow-right" @click="start(next.id)"
            >Weiter mit {{ next.id }}</UButton
          >
          <UButton v-if="records.length || finished" block variant="soft" icon="i-lucide-notebook-text" @click="showOverview"
            >Auswertung · {{ records.length }}</UButton
          >
        </template>
      </template>

      <template v-else-if="panel === 'steps'">
        <p>{{ reviewed(selected) }} von {{ selected.steps.length }} bewertet. Antippen zum Nachlesen.</p>
        <ol class="divide-y divide-default">
          <li v-for="(one, i) in selected.steps" :key="one.title">
            <button
              type="button"
              class="flex w-full items-center gap-2 py-2 text-left"
              :aria-current="i === position && !finished ? 'step' : undefined"
              @click="showTask(i)"
            >
              <span class="w-5 text-muted">{{ i + 1 }}</span>
              <span class="min-w-0 flex-1">
                <strong :class="i === position && !finished && 'text-primary'">{{ one.title }}</strong>
                <span class="block text-sm text-muted"
                  >{{ one.view }} · {{ i < reached ? 'erreicht' : i === position ? 'aktuell' : 'noch offen' }}</span
                >
              </span>
              <span
                v-if="rating(selected, i) !== 'open'"
                class="text-sm"
                :class="rating(selected, i) === 'change' && 'text-warning'"
                >{{ ratingNames[rating(selected, i)] }}</span
              >
            </button>
          </li>
        </ol>
        <UButton v-if="finished && next" block @click="start(next.id)">Weiter mit {{ next.id }}</UButton>
        <UButton block variant="soft" @click="showOverview">Zur Auswertung</UButton>
      </template>

      <template v-else-if="panel === 'overview'">
        <p v-if="!records.length">Noch keine Bewertungen. Wähle im Ablauf einen Schritt und markiere „Passt“ oder „Ändern“.</p>
        <template v-else>
          <p class="font-semibold">{{ count }} bewertet · {{ changes.length }} ändern</p>
          <p class="text-sm text-muted">
            {{
              volatile
                ? 'Tab-Speicher nicht verfügbar. Vor dem Neuladen exportieren.'
                : 'Nur für diesen Tab. Vor dem Schließen exportieren.'
            }}
          </p>
          <USwitch v-model="filter" label="Nur Änderungen" />
          <UButton v-if="visibleEntries.length" block icon="i-lucide-download" @click="panel = 'export'">{{
            filter ? 'Änderungen exportieren' : 'Notizen exportieren'
          }}</UButton>
          <p v-if="filter && !changes.length">Keine offenen Änderungen.</p>
          <ul class="divide-y divide-default">
            <li v-for="row in visibleEntries" :key="row.key">
              <button type="button" class="grid w-full gap-1 py-3 text-left" @click="showTask(row.index, true, row.flow, true)">
                <span class="text-sm text-muted">{{ row.flow.id }} · Schritt {{ row.index + 1 }} · {{ row.step.view }}</span>
                <span class="font-semibold"
                  >{{ row.step.title }} ·
                  <span :class="row.item.rating === 'change' ? 'text-warning' : 'text-primary'">{{
                    ratingNames[row.item.rating]
                  }}</span></span
                >
                <span v-if="row.item.observed" class="text-sm whitespace-pre-wrap">{{ row.item.observed }}</span>
                <span v-if="row.item.proposal" class="text-sm whitespace-pre-wrap text-muted"
                  >Vorschlag · {{ row.item.proposal }}</span
                >
              </button>
            </li>
          </ul>
          <UButton v-if="!confirmClear" color="error" variant="ghost" @click="confirmClear = true">Notizen löschen</UButton>
          <div v-else class="grid gap-2">
            <p>Alle Bewertungen und Notizen in diesem Tab löschen?</p>
            <UButton color="neutral" variant="outline" @click="confirmClear = false">Behalten</UButton>
            <UButton
              color="error"
              @click="
                clearReview();
                confirmClear = false
              "
              >Alle löschen</UButton
            >
          </div>
        </template>
        <UButton v-if="active" block color="neutral" variant="outline" @click="showTask()">Zum Ablauf</UButton>
      </template>

      <template v-else>
        <p class="text-sm text-muted">
          {{ filter ? 'Nur Einträge mit „Ändern“.' : 'Alle Einträge.' }} Prüfe den Text vor der Weitergabe.
        </p>
        <textarea
          ref="reportField"
          aria-label="Notizen als Markdown"
          readonly
          :value="markdown"
          rows="7"
          class="min-h-11 w-full rounded-lg border border-[var(--field-edge)] bg-muted p-3 text-base"
        />
        <p v-if="status" role="status">{{ status }}</p>
        <UButton block icon="i-lucide-copy" @click="copy">Text kopieren</UButton>
        <UButton block variant="soft" icon="i-lucide-download" @click="download">Markdown speichern</UButton>
        <UButton block color="neutral" variant="ghost" @click="showOverview">Zur Auswertung</UButton>
      </template>
      <template v-if="panel === 'steps' || (panel === 'task' && finished && current && !editing && !fromOverview)">
        <details class="border-t border-default text-sm">
          <summary class="min-h-11 cursor-pointer py-3 font-semibold text-primary">Zusammenhang und Gegenprobe</summary>
          <p class="mb-2 font-semibold text-highlighted">{{ selected.question }}</p>
          <p>{{ selected.relation }}</p>
          <p class="mt-3"><strong>Beim nächsten Mal</strong> · {{ selected.countercheck }}</p>
          <p class="mt-2 text-muted">Ein anderer Weg kann die automatische Aufgabe offenlassen. Deine Notizen bleiben erhalten.</p>
        </details>
        <UButton block color="neutral" variant="outline" icon="i-lucide-rotate-ccw" @click="start(selected.id)"
          >{{ selected.id }} wiederholen</UButton
        >
      </template>
    </div>
  </BottomSheet>
</template>

<style scoped>
.review {
  overflow-wrap: anywhere;
}
.review textarea {
  font-size: max(16px, 1rem);
}
.review button[aria-current='step'] {
  font-weight: 650;
}
.review :deep(button[aria-pressed='true']) {
  box-shadow: inset 0 0 0 2px currentColor;
}
</style>
