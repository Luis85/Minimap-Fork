/** Ein Versandstand gilt nur für die Anmeldung und die Fassung des gesicherten Versuchs (release/08). */
import { computed, onScopeDispose, shallowReactive, shallowRef, watch, type ShallowRef } from 'vue'
import type { FeedbackRow } from '../../../shared/contract/feedback'
import type { FeedbackDraft, FeedbackRef } from '../../../shared/feedback'
import { api } from '../app/api'
import type { createLocalFeedback } from './feedback-drafts'

type Update = Parameters<Parameters<typeof api.feedback.onSending>[0]>[0]
type Local = ReturnType<typeof createLocalFeedback>

/** Ein später Beginn darf das Ende desselben Versuchs nicht wieder aufheben. */
function newer(update: Update, previous?: Update) {
  if (!previous || update.revision > previous.revision) return true
  return update.revision === previous.revision && previous.sending && !update.sending
}

export function createFeedbackSending(local: Local, activity: Readonly<ShallowRef<string | undefined>>) {
  const latest = shallowReactive(new Map<string, Update>())
  const pending = new Map<string, Update>()
  const declines = new WeakMap<Update, string>()
  const changes = shallowRef(0)
  let stop: (() => void) | undefined
  let early: Update[] | undefined
  let automatic = false

  // Das Ende steht fest, auch wenn der Beleg noch nicht lesbar ist.
  function display(row: FeedbackRow) {
    const change = latest.get(row.id)
    // Aus dem Ereignis kennen wir den Versand, auch wenn gerade kein Lesen gelingt.
    // Nur ein erfolgreich gelesenes Profil darf den Wortlaut oder die Revision ändern.
    if (!change || change.revision < row.revision || change.sending === !!row.sending) return row
    const result = { ...row }
    if (change.sending) result.sending = true
    else delete result.sending
    return result
  }
  const rows = computed(() => local.rows.value.map(display))
  const sending = computed(() => {
    const current = local.draft.value
    if (!current || local.receipt.value || local.dirty.value) return false
    const listed = rows.value.find((row) => row.id === current.id)
    if (!listed?.sending) return false
    // Bei einem anderen Wortlaut zeigt nur die Liste den Versand an.
    const revision = latest.get(current.id)?.revision ?? listed.revision
    return revision === current.revision || (current.status.kind === 'draft' && revision === current.revision + 1)
  })
  const newerAttempt = computed(() => {
    const current = local.draft.value
    if (!current || !local.rows.value.some((entry) => entry.id === current.id)) return false
    const last = latest.get(current.id)
    // Auch nach dem Ende bleibt die alte Fassung überholt, bis das Nachlesen gelingt.
    return !!last && last.revision > current.revision
  })

  function receive(update: Update) {
    if (early) return void early.push(update)
    if (local.registration.value !== update.registration || !newer(update, latest.get(update.id))) return
    latest.set(update.id, update)
    pending.set(update.id, update)
    changes.value++
  }

  // Der Hauptprozess kann den letzten Stand noch vor der Öffnungsantwort liefern.
  function listen() {
    early = []
    stop = api.feedback.onSending(receive)
  }

  function opened() {
    const queued = early
    early = undefined
    for (const update of queued ?? []) receive(update)
  }

  function reset() {
    stop?.()
    stop = undefined
    early = undefined
    latest.clear()
    pending.clear()
  }
  onScopeDispose(reset)

  function selected({ id }: Update) {
    return local.draft.value?.id === id && (!local.dirty.value || local.verifying.value)
  }

  // Eine lange GitHub-Anfrage betrifft nur den ausgewählten Beitrag. Die Zeilen
  // anderer Beiträge lassen sich währenddessen unabhängig aus dem Profil lesen.
  function mustWait({ id }: Update) {
    const current = activity.value
    if (!current) return false
    return local.draft.value?.id === id || !['previewing', 'publishing', 'checking'].includes(current)
  }

  // Neben einer anderen Eingabe wird nur die Zeile aktualisiert. Ist inzwischen genau
  // diese Auswahl unterwegs, gehört das Nachlesen wieder dem ausgewählten Beitrag.
  function background(update: Update) {
    void local.checkEntry(update.id, (row) => {
      const current = latest.get(update.id)
      if (current?.revision !== update.revision) return false
      // Auch bei unklarem Ausgang belegt die gelesene Fassung mindestens den Versuch.
      // Das Ende schaltet „Sendet“ aus und löst für dieselbe Revision das Nachlesen aus.
      const hasAttempt = row && row.revision >= update.revision
      if (current !== update && !hasAttempt) return 'retry'
      if ((hasAttempt || !mustWait(update)) && !selected(update)) return true
      pending.set(update.id, current)
      changes.value++
      return 'retry'
    })
  }

  function alreadyRead(update: Update, current: FeedbackDraft, listed?: FeedbackRow) {
    if (current.revision !== update.revision) return false
    if (update.sending) return !!listed?.sending
    // Nur ein vor der eigenen Antwort gemeldetes Ende ist durch deren Nachlesen erledigt.
    // Bei einer späten Meldung oder einem Lesefehler steht die Bestätigung noch aus.
    return (
      declines.get(update) === 'unclear' &&
      current.status.kind === 'unclear' &&
      listed?.revision === update.revision &&
      !listed.sending
    )
  }

  function selection(update: Update) {
    const listed = local.rows.value.find((row) => row.id === update.id)
    if (listed && listed.revision > update.revision) return
    const current = local.draft.value
    if (!current || !selected(update)) return background(update)
    if (current.revision > update.revision) return
    if (alreadyRead(update, current, listed)) return
    return current
  }

  /** Eine erneute Lektüre des eigenen Versuchs darf dessen Ablehnungsgrund nicht löschen. */
  function declined(ref: FeedbackRef, reason: string) {
    const update = pending.get(ref.id)
    if (update && !update.sending && update.revision === ref.revision + 1) declines.set(update, reason)
  }

  function observe(refresh: (row: FeedbackDraft, attempt: FeedbackRef, reason?: string) => Promise<void>) {
    watch([changes, activity, local.saving], () => {
      if (local.saving.value) return
      for (const [id, update] of pending) {
        if (mustWait(update)) continue
        pending.delete(id)
        const current = selection(update)
        if (!current) continue
        // Nur das synchrone Setzen von 'reading' ist von einer Wahl im Dialog zu unterscheiden.
        automatic = true
        void refresh(current, update, declines.get(update))
        automatic = false
      }
    })
  }

  return { listen, opened, reset, observe, declined, rows, sending, newerAttempt, automatic: () => automatic }
}
