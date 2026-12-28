/** Prüfhilfe außerhalb der Handy-App. Die Simulation kann ein Ziel erreichen, ein Urteil gibt nur der Mensch ab. */
import * as v from 'valibot'
import { computed, ref, watch, watchEffect } from 'vue'
import { inPreview, packaged } from './edition-file'
import { displayed, type Page } from './studio-model'
import { begin, discountDecision, flows, otherConcept, type Flow } from './flows'
import { chatOf, s } from './store'

export const active = ref<Flow>()
export const reached = ref(0)
export const finished = computed(() => !!active.value && reached.value === active.value.steps.length)
export const position = computed(() => (finished.value ? reached.value - 1 : reached.value))
export const task = computed(() => active.value?.steps[position.value])

/** Texte der Vorschau sind rein darstellend. Die Bedingungen des Prüfwegs bleiben unverändert. */
export function look(page: Page) {
  if (!packaged) return
  const flow = active.value?.id
  return displayed(packaged, flow ? { page, flow, step: position.value + 1 } : { page })
}

/** Hilf auf einem anderen Weg weiter, ohne ihn als erreicht oder als Fehler zu werten. */
export const recovery = computed(() => {
  const id = active.value?.id
  if (!id || finished.value) return
  if (id === 'Start' && !s.first)
    return {
      message: 'Der Zugriff ist beendet. Zum Prüfen eines ersten Projekts kannst du den Erststart erneut durchspielen.',
      label: 'Erststart wiederholen',
      kind: 'restart'
    }
  if (id === 'UC3' && position.value === 0 && !chatOf('index')?.request)
    return {
      message: 'Der Befehl ist schon entschieden. Für die einmalige Freigabe kannst du den Ablauf wiederholen.',
      label: 'Freigabe erneut ausprobieren',
      kind: 'restart'
    }
  if (id === 'UC5') {
    const message = otherConcept(position.value)
    if (message) return { message, label: 'Auswahl erneut ausprobieren', kind: 'restart' }
  }
  if (id === 'UC9' && discountDecision()?.reach === 'local')
    return {
      message: 'Du hast die Entscheidung lokal gesendet. Eine spätere Nachricht teilt sie nicht nachträglich.',
      label: 'Teilen erneut ausprobieren',
      kind: 'restart'
    }
  if (id === 'UC11' && position.value < 3 && !s.paired)
    return {
      message: 'Der Zugriff ist schon beendet. Die alten Entwürfe wurden gelöscht.',
      label: 'Abriss erneut ausprobieren',
      kind: 'restart'
    }
  if (id === 'UC11' && position.value === 2 && !s.is.newVersion && s.reloadedDraft !== 'suche')
    return {
      message: 'Schreibe im Chat „Suche verbessern“ einen neuen Text. Lade die neue Fassung erst dann.',
      label: 'Update erneut zeigen',
      kind: 'update'
    }
})

export function startFlow(id?: string) {
  active.value = undefined
  reached.value = 0
  if (!id) return
  const flow = flows.find((one) => one.id === id)
  if (!flow) return
  begin(id)
  active.value = flow
}

watchEffect(() => {
  const flow = active.value
  if (!flow) return
  let index = reached.value
  while (flow.steps[index]?.reached()) index++
  reached.value = index
})

const note = v.pipe(v.string(), v.maxLength(1500))
const entry = v.object({
  rating: v.picklist(['open', 'good', 'change']),
  observed: note,
  proposal: note
})
type Entry = v.InferOutput<typeof entry>
const empty = (): Entry => ({ rating: 'open', observed: '', proposal: '' })
const storageKey = 'minimap.zielbild.review.v1'
// Ein exportierter Entwurf und seine Vorschau dürfen Notizen des umgebenden Tabs weder lesen noch ersetzen.
const isolated = inPreview || !!packaged
export const volatile = ref(isolated)

const keyFor = (flow: Flow, index: number) => flow.id + '-' + (index + 1)
function blankNotes(): Record<string, Entry> {
  const result: Record<string, Entry> = {}
  for (const flow of flows)
    flow.steps.forEach((_, index) => {
      result[keyFor(flow, index)] = empty()
    })
  return result
}
function read() {
  const result = blankNotes()
  if (isolated) return result
  try {
    const raw = sessionStorage.getItem(storageKey)
    if (!raw) return result
    const saved = v.safeParse(v.record(v.string(), v.unknown()), JSON.parse(raw))
    if (saved.success)
      for (const key of Object.keys(saved.output)) {
        if (!Object.hasOwn(result, key)) continue
        const checked = v.safeParse(entry, saved.output[key])
        if (checked.success) result[key] = checked.output
      }
  } catch {
    volatile.value = true
  }
  return result
}

const notes = ref(read())
export function rating(flow: Flow, index: number) {
  return notes.value[keyFor(flow, index)]?.rating ?? 'open'
}
export function noteFor(flow: Flow, index: number) {
  return notes.value[keyFor(flow, index)]!
}

export const records = computed(() =>
  flows.flatMap((flow) =>
    flow.steps.flatMap((step, index) => {
      const key = keyFor(flow, index)
      const item = notes.value[key]
      return item && (item.rating !== 'open' || item.observed.trim() || item.proposal.trim())
        ? [{ flow, index, step, key, item }]
        : []
    })
  )
)
export const reviewed = (flow: Flow) => flow.steps.filter((_, index) => rating(flow, index) !== 'open').length
export const changes = computed(() => records.value.filter(({ item }) => item.rating === 'change'))

watch(
  notes,
  () => {
    if (isolated) return
    try {
      if (records.value.length)
        sessionStorage.setItem(storageKey, JSON.stringify(Object.fromEntries(records.value.map(({ key, item }) => [key, item]))))
      else sessionStorage.removeItem(storageKey)
      volatile.value = false
    } catch {
      // Lokale HTML-Dateien oder gesperrter Speicher. Kein Wechsel in dauerhaften Speicher.
      volatile.value = true
    }
  },
  { deep: true }
)

export function clearReview() {
  notes.value = blankNotes()
}

export const ratingNames = { good: 'Passt', change: 'Ändern', open: 'Unbewertet' }

/** Nur ausdrücklich geschriebene Prüfeinträge und feste Aufgaben, nie Inhalte aus dem Handy. */
export function report(onlyChanges = false) {
  const lines = [onlyChanges ? '# Remote Control · Änderungswünsche' : '# Remote Control · Durchgang', '']
  for (const { flow, step, index, item } of onlyChanges ? changes.value : records.value) {
    lines.push(
      '## ' + flow.id + ' · ' + flow.title + ' · Schritt ' + (index + 1) + ' von ' + flow.steps.length,
      '',
      step.view + ' · ' + step.title + ' · ' + ratingNames[item.rating],
      '',
      'Aufgabe · ' + step.goal,
      '',
      'Erwartet · ' + step.outcome,
      '',
      'Prüffrage · ' + flow.question,
      ''
    )
    for (const [label, value] of [
      ['Beobachtung', item.observed],
      ['Vorschlag', item.proposal]
    ] as const) {
      if (value.trim())
        lines.push(
          label,
          '',
          ...value
            .trim()
            .split(/\r?\n/)
            .map((line) => '    ' + line),
          ''
        )
    }
  }
  return lines.join('\n')
}
