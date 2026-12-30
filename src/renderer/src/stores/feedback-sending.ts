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
  const changes = shallowRef(0)
  let stop: (() => void) | undefined
  let early: Update[] | undefined
  let automatic = false

  // Das Ende steht fest, auch wenn der Beleg noch nicht lesbar ist.
  function display(row: FeedbackRow) {
    const change = latest.get(row.id)
    if (row.state !== 'unclear' || change?.revision !== row.revision || change.sending === !!row.sending) return row
    const result = { ...row }
    if (change.sending) result.sending = true
    else delete result.sending
    return result
  }
  const rows = computed(() => local.rows.value.map(display))
  const sending = computed(() => {
    const current = local.draft.value
    return (
      !!current &&
      !local.receipt.value &&
      rows.value.some((row) => row.id === current.id && row.revision === current.revision && row.sending)
    )
  })
  const newerAttempt = computed(() => {
    const current = local.draft.value
    if (!current) return false
    const last = latest.get(current.id)
    return !!last?.sending && last.revision > current.revision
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
    return local.draft.value?.id === id && (!local.dirty.value || local.verifying.value) && !local.receipt.value
  }

  // Neben einer anderen Eingabe wird nur die Zeile aktualisiert. Ist inzwischen genau
  // diese Auswahl unterwegs, gehört das Nachlesen wieder dem ausgewählten Beitrag.
  function background(update: Update) {
    void local.checkEntry(update.id, () => {
      if (latest.get(update.id) !== update) return false
      if (!activity.value && !selected(update)) return true
      pending.set(update.id, update)
      changes.value++
      return false
    })
  }

  function observe(refresh: (row: FeedbackDraft, attempt: FeedbackRef) => Promise<void>) {
    watch([changes, activity, local.saving], () => {
      if (activity.value || local.saving.value) return
      for (const [id, update] of pending) {
        pending.delete(id)
        const listed = local.rows.value.find((row) => row.id === id)
        if (listed && listed.revision > update.revision) continue
        const current = local.draft.value
        if (!current || !selected(update)) {
          background(update)
          continue
        }
        if (current.revision > update.revision) continue
        if (update.sending && current.revision === update.revision && listed?.sending) continue
        automatic = true
        void refresh(current, update).finally(() => {
          automatic = false
        })
        // Die nächste Auswahl erst beurteilen, wenn die laufende Antwort feststeht.
        if (activity.value) return
      }
    })
  }

  return { listen, opened, reset, observe, rows, sending, newerAttempt, automatic: () => automatic }
}
