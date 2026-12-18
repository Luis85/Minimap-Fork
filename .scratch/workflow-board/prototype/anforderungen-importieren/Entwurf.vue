<script setup lang="ts">
/**
 * Clickdummy workflow-board/61: das echte Fenster der App (`App.vue`) mit dem Feature Backlog. Neu sind „⋯“ in dessen
 * Kopfzeile (`BacklogMoreMenu.vue`, per Teleport in die Aktionen, weil die Kopfzeile noch kein Menü hat) und der
 * Dialog „Anforderungen importieren“ (`ImportRequirementsDialog.vue`). Nur hier steht, was der Browser nicht hat:
 * der Ordnerdialog des Systems, das Lesen der Quelle und das Schreiben, als Zeitgeber über erfundene Daten.
 */
import { onBeforeUnmount, ref, shallowRef, watch } from 'vue'
import type { TriageStatus } from '@src/shared/workflow/model'
import App from '@src/renderer/src/App.vue'
import { useSidebarActions } from '@src/renderer/src/composables/use-sidebar-actions'
import { useClickdummy } from '@clickdummy/kit'
import BacklogMoreMenu from './BacklogMoreMenu.vue'
import ImportRequirementsDialog from './ImportRequirementsDialog.vue'
import { previewOf, type FieldNames, type ImportDialogView, type ProblemKind, type TicketType, type TypeTarget } from './modell'
import { closedState, viewFor } from './zustaende'

const { state, isOn } = useClickdummy()
const actions = useSidebarActions()
const view = ref<ImportDialogView | null>(null)
const target = shallowRef<HTMLElement | null>(null)
let timer: ReturnType<typeof setTimeout> | undefined
/** Ein Zustand, den der Entwurf selbst setzt, baut den Dialog nicht neu: Die Wahl des Nutzers bleibt. */
let own = false

// Die Aktionen der Kopfzeile des Feature Backlogs; das Ziel des Teleports folgt dem DOM.
const observer = new MutationObserver(() => {
  const actionsRow = document.getElementById('features-title')?.closest('header')?.querySelector<HTMLElement>('.actions')
  if (actionsRow !== target.value) target.value = actionsRow ?? null
})
observer.observe(document.body, { childList: true, subtree: true })
onBeforeUnmount(() => {
  observer.disconnect()
  clearTimeout(timer)
})

/** Wartet, bis das Fenster der Umgebung steht; davor geht kein Sprung ins Feature Backlog. */
async function ready(): Promise<void> {
  for (let tries = 0; tries < 200 && !document.querySelector('.environment'); tries++) {
    await new Promise((resolve) => setTimeout(resolve, 25))
  }
}

function go(name: string): void {
  if (state.value === name) return
  own = true
  state.value = name
}

watch(
  state,
  async (name) => {
    if (own) {
      own = false
      return
    }
    clearTimeout(timer)
    view.value = viewFor(name, isOn)
    await ready()
    actions.features()
    if (name === 'liest') timer = setTimeout(() => (state.value = 'zuordnung'), 900)
  },
  { immediate: true }
)

/** Jede Änderung an der Wahl verwirft die Vorschau. */
function change(apply: (current: ImportDialogView) => void): void {
  if (!view.value) return
  apply(view.value)
  view.value.preview = null
  view.value.openProblems = []
}

const setField = (key: keyof FieldNames, value: string): void => change((v) => (v.choices.fields[key] = value))
const setTarget = (key: string, to: TypeTarget): void => change((v) => (v.choices.types[key]!.target = to))
const setKind = (key: string, kind: TicketType): void => change((v) => (v.choices.types[key]!.kind = kind))
const setStatus = (value: string, to: TriageStatus): void => change((v) => (v.choices.statuses[value] = to))

function preview(): void {
  if (view.value?.scan) view.value.preview = previewOf(view.value.scan, view.value.choices)
  go('vorschau')
}

function toggleProblem(kind: ProblemKind, open: boolean): void {
  if (!view.value) return
  const rest = view.value.openProblems.filter((one) => one !== kind)
  view.value.openProblems = open ? [...rest, kind] : rest
}

/** Schreibt scheinbar: der Fortschritt in Schritten, dann das Ergebnis mit den Zahlen der gewählten Vorschau. */
function write(): void {
  const current = view.value
  const preview = current?.preview
  if (!current || !preview) return
  const total = preview.writes
  const finished = viewFor('ergebnis', isOn)?.phase
  const failed = finished?.kind === 'done' ? finished.failed : []
  const loose = preview.problems.some(({ kind }) => kind === 'withoutFeature') ? 1 : 0
  let done = 0
  const step = (): void => {
    done = Math.min(total, done + 9)
    current.phase = { kind: 'writing', done, total }
    if (done < total) timer = setTimeout(step, 40)
    else
      timer = setTimeout(() => {
        current.phase = {
          kind: 'done',
          epics: preview.epics.fresh,
          features: preview.features + loose,
          tickets: preview.tickets,
          created: total - failed.length,
          failed
        }
        go('ergebnis')
      }, 300)
  }
  current.phase = { kind: 'writing', done, total }
  timer = setTimeout(step, 40)
}

function start(): void {
  go('schreibt')
  write()
}

function choose(): void {
  state.value = 'liest'
}
</script>

<template>
  <App />
  <Teleport v-if="target" :to="target">
    <BacklogMoreMenu @import="state = 'quelle'" />
  </Teleport>
  <ImportRequirementsDialog
    v-if="view"
    :view="view"
    @close="state = closedState"
    @backlog="state = closedState"
    @choose="choose"
    @field="setField"
    @fields="view.fieldsOpen = $event"
    @target="setTarget"
    @kind="setKind"
    @status="setStatus"
    @preview="preview"
    @start="start"
    @problem="toggleProblem"
  />
</template>
