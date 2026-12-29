/** Entwürfe im offenen Fenster (release/08). Jede Eingabe geht unmittelbar an den Profilspeicher. */
import { computed, shallowRef } from 'vue'
import { refOf, type FeedbackDraft, type FeedbackFields, type FeedbackSummary } from '../../../shared/feedback'
import { untilAborted } from '../../../shared/util/until-aborted'
import { api } from '../app/api'
import { blankFeedback, summaryOf, tooLong } from '../frame/feedback'

const unknown = { reason: 'unconfirmed' } as const
const closed = { reason: 'feedback-closed' } as const

/** Auch wenn die Verbindung zum Hauptprozess endet, bleibt die Eingabe im Dialog. */
export async function answer<T>(call: () => Promise<T>): Promise<T | typeof unknown> {
  try {
    return await call()
  } catch {
    return unknown
  }
}

/** Nur bei lokalen Antworten begrenzen. Für GitHub gelten die Fristen des Adapters. */
export function confirmed<T>(call: () => Promise<T>) {
  return untilAborted(answer(call), AbortSignal.timeout(10_000), unknown)
}

export function createLocalFeedback() {
  const registration = shallowRef<number>()
  const rows = shallowRef<FeedbackSummary[]>([])
  const draft = shallowRef<FeedbackDraft>()
  const fields = shallowRef<FeedbackFields>(blankFeedback())
  const version = shallowRef('')
  const dirty = shallowRef(false)
  const saving = shallowRef(false)
  const failure = shallowRef<string>()
  const editable = computed(() => !draft.value || draft.value.status.kind === 'draft')
  let sequence = 0
  let input = 0
  let waiting = Promise.resolve()
  let revoke: (() => void) | undefined

  function select(row?: FeedbackDraft): void {
    input++
    draft.value = row
    fields.value = row?.fields ?? blankFeedback()
    dirty.value = false
    failure.value = undefined
  }

  function remember(row: FeedbackDraft): void {
    rows.value = [summaryOf(row), ...rows.value.filter((other) => other.id !== row.id)].sort(
      (a, b) => b.updatedAt - a.updatedAt
    )
  }

  function begin(dialog: { registration: number; drafts: FeedbackSummary[]; version: string }) {
    registration.value = dialog.registration
    version.value = dialog.version
    rows.value = dialog.drafts
    sequence = 0
    select()
  }

  function reset(): void {
    registration.value = undefined
    rows.value = []
    waiting = Promise.resolve()
    saving.value = false
    revoke = undefined
    select()
  }

  function read(id: string) {
    const active = registration.value
    if (!active) return closed
    return confirmed(() => api.feedback.read({ registration: active, id }))
  }

  /** Sofort abschicken, nur die Antworten in Aufrufreihenfolge auswerten. Keinen Text aus einer Antwort zurück ins Feld schreiben. */
  function save(asNew = false): void {
    const active = registration.value
    if (!active || !editable.value) return
    revoke?.()
    revoke = undefined
    const mine = ++input
    dirty.value = true
    // Nach einer ausgebliebenen Bestätigung ist ungewiss, ob der allererste Aufruf bereits einen Eintrag angelegt hat.
    if (failure.value === 'unconfirmed' && !asNew) return
    if (tooLong(fields.value)) {
      failure.value = 'over-limit'
      return
    }
    const current = draft.value
    const ref = asNew ? undefined : saving.value ? { after: sequence } : current && refOf(current)
    const edit = { ref, fields: fields.value }
    const order = ++sequence
    saving.value = true
    failure.value = undefined
    const sent = confirmed(() => api.feedback.save({ registration: active, sequence: order, edit }))
    waiting = waiting.then(async () => {
      const result = await sent
      if (active !== registration.value) return
      if ('value' in result) {
        draft.value = result.value
        remember(result.value)
      }
      if (order === sequence) saving.value = false
      if (mine !== input) return
      if ('reason' in result) failure.value = result.reason
      else dirty.value = false
    })
  }

  function update(patch: Partial<FeedbackFields>) {
    if (!registration.value || !editable.value) return
    fields.value = { ...fields.value, ...patch }
    save()
  }

  function unsaved() {
    return dirty.value || saving.value
  }

  async function settled(): Promise<boolean> {
    const last = waiting
    await last
    return last === waiting && !unsaved()
  }

  /** Eine neue Eingabe während der Frage in einem anderen Fenster widerruft auch eine frühere Zustimmung. */
  async function leave(withdraw: () => void) {
    revoke = withdraw
    return settled()
  }

  return {
    registration,
    rows,
    draft,
    version,
    fields,
    dirty,
    saving,
    failure,
    editable,
    begin,
    reset,
    select,
    remember,
    read,
    save,
    update,
    unsaved,
    settled,
    leave
  }
}
