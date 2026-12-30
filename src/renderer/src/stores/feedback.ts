/** Rückmeldungen im Profil. Vorschau, Versand und manuelle Zuordnung am Tor (release/08). */
import { computed, shallowRef, watch } from 'vue'
import { defineStore } from 'pinia'
import {
  feedbackTooLong,
  refOf,
  type FeedbackFields,
  type FeedbackDraft,
  type FeedbackDecision,
  type FeedbackPost
} from '../../../shared/feedback'
import { feedbackReady, feedbackText } from '../../../shared/feedback-text'
import { api } from '../app/api'
import { m } from '../composables/use-i18n'
import { copyOf, feedbackNotice, sameFields } from '../frame/feedback'
import { confirmed, createLocalFeedback } from './feedback-drafts'
import { createFeedbackPublication } from './feedback-publication'
import { createFeedbackDialog } from './feedback-recovery'
import { createFeedbackReview } from './feedback-review'

type Preview = Extract<Awaited<ReturnType<typeof api.feedback.preview>>, { ok: true }>['value']
type Outcome = Extract<Awaited<ReturnType<typeof api.feedback.reconcile>>, { ok: true }>['value']
type DisplayStatus = FeedbackDraft['status'] | { kind: 'unclear'; post: FeedbackPost; attemptedAt?: undefined }

export const useFeedbackStore = defineStore('feedback', () => {
  const local = createLocalFeedback()
  const { registration, fields, draft, rows, version, dirty, saving, failure, editable, receipt } = local
  const notice = shallowRef<string>()
  const dialog = createFeedbackDialog(local, notice)
  const { activity, recoveryReason, recovery, open, prepareRestart, restart, cancelRestart, staying, leave } = dialog
  const offers = createFeedbackReview(local)
  const preview = shallowRef<Preview>()
  const unread = shallowRef<Preview['post']>()
  const { verifying } = local
  const { sending, newerAttempt } = dialog.updates
  const needsRead = computed(() => verifying.value || (!dirty.value && newerAttempt.value))
  const copied = shallowRef<boolean>()
  let copyRevision = 0

  const ready = computed(() => feedbackReady(fields.value))
  const system = computed(() => m().feedback.systems[api.host.id])
  // Nach dem Klick ist die alte Fassung kein Beweis mehr für den Versandstand.
  const state = computed<DisplayStatus | undefined>(() =>
    unread.value ? { kind: 'unclear', post: unread.value } : draft.value?.status
  )
  const issue = computed(
    () => receipt.value?.issue ?? (state.value?.kind === 'published' ? state.value.issue : undefined)
  )
  // Nach dem Löschen in einem anderen Fenster bleibt der angezeigte Beleg noch kopierbar.
  const removed = computed(() => {
    const current = draft.value
    return !!current && !dirty.value && !rows.value.some((entry) => entry.id === current.id)
  })
  const text = computed(() => {
    if (preview.value) return preview.value.post
    if (state.value && state.value.kind !== 'draft') return state.value.post
    return feedbackText(fields.value, version.value, api.host.id, m().feedback)
  })
  // Während der Kontoabfrage kann die Sprache wechseln. Kopie und Längenhinweis gelten nur für diesen Wortlaut.
  watch(
    [() => text.value.title, () => text.value.body],
    () => {
      forgetCopy()
      if (notice.value === 'feedback-too-long') notice.value = undefined
    },
    { flush: 'sync' }
  )
  const reason = computed(() => failure.value ?? notice.value)
  const message = computed(() => feedbackNotice(reason.value, api.host.id))
  const blocked = computed(() => !!activity.value || !registration.value || !!recoveryReason.value)
  const tooLarge = computed(() => feedbackTooLong(text.value))
  const locked = computed(
    () => blocked.value || !editable.value || !!preview.value || !!unread.value || needsRead.value
  )
  const canPreview = computed(
    () => ready.value && !tooLarge.value && !locked.value && !dirty.value && !!draft.value && !saving.value
  )

  function forgetCopy() {
    copyRevision++
    copied.value = undefined
  }

  function clearNotice() {
    staying.value = false
    copied.value = undefined
    notice.value = undefined
  }

  function show(row?: FeedbackDraft, unsaved?: Outcome['unsaved']) {
    offers.clear()
    if (row?.id !== draft.value?.id) forgetCopy()
    // Bei gleichem Wortlaut kann die Auswahl zum Kopieren von Hand stehen bleiben.
    notice.value = undefined
    preview.value = undefined
    unread.value = undefined
    local.select(row, unsaved)
    if (!local.unsaved()) staying.value = false
  }

  /** Der Versandstand bleibt im Profil. Ein neuer Dialog liest seine Auswahl selbst. */
  async function dispose() {
    const closing = dialog.reset()
    show()
    await closing
  }

  async function close(discard = false) {
    if (activity.value === 'closing') return false
    // Eine Verwerfensfrage unterbricht das Nachlesen nicht und entsperrt die Felder nicht vorzeitig.
    if (!discard && local.unsaved() && !saving.value) return false
    const here = dialog.session
    offers.clear()
    activity.value = 'closing'
    // Ohne laufende Sicherung den Dialog vor der nächsten Antwort schließen, auch während eines Neustarts.
    const saved = !saving.value || (await local.settled())
    if (dialog.session !== here) return false
    if (!saved && !discard) {
      activity.value = undefined
      return false
    }
    await dispose()
    return true
  }

  function update(patch: Partial<FeedbackFields>) {
    if (locked.value) return
    clearNotice()
    local.update(patch)
  }

  function retry(asNew = false) {
    if (locked.value || saving.value || !dirty.value) return
    clearNotice()
    local.save(asNew)
  }

  function missing(id: string) {
    local.forget(id)
    const current = draft.value
    if (current?.id === id) verifying.value = false
    if (current?.id === id && current.status.kind === 'draft' && !unread.value) {
      local.conflict('feedback-missing')
    } else notice.value = current?.id === id ? 'feedback-removed' : 'feedback-gone'
  }

  /** Bei gleicher Kennung kann der angezeigte Text inzwischen nur noch in diesem Fenster stehen. */
  function keepText(row: FeedbackDraft, latest: FeedbackDraft, unsaved?: Outcome['unsaved']) {
    if (row.status.kind !== 'draft' || sameFields(latest.fields, row.fields)) return false
    if (unsaved) local.protectPending(latest, unsaved)
    verifying.value = false
    unread.value = undefined
    local.conflict('feedback-changed')
    return true
  }

  async function rejected(row: FeedbackDraft, here: number, reason: string, sent?: Preview) {
    if (reason === 'feedback-too-long') {
      // Für den hier schon zu langen Text steht der Grund direkt an der gesperrten Vorschau.
      if (!tooLarge.value) notice.value = reason
      return
    }
    if (reason === 'feedback-missing') return missing(row.id)
    if (['feedback-changed', 'feedback-locked', 'feedback-busy', 'expired'].includes(reason)) {
      await verifyCurrent(row, here, reason)
    } else if (sent || reason === 'unconfirmed' || activity.value === 'checking') {
      await refresh(row, here, reason, sent)
    } else notice.value = reason
  }

  async function verifyCurrent(row: FeedbackDraft, here: number, reason: string) {
    if (row.status.kind === 'draft') {
      verifying.value = true
      local.conflict('unconfirmed')
    }
    const silent = activity.value !== 'checking' && (reason === 'feedback-changed' || reason === 'feedback-locked')
    await refresh(row, here, silent ? undefined : reason)
  }

  dialog.updates.observe(async (row, attempt, reason) => {
    const here = dialog.session
    activity.value = 'reading'
    preview.value = undefined
    offers.clear()
    // Der direkt folgende Versuch kann nur aus genau diesem gesicherten Wortlaut entstanden sein.
    if (reason || unread.value || row.revision + 1 === attempt.revision) await refresh(row, here, reason)
    else await verifyCurrent(row, here, 'feedback-changed')
    if (here === dialog.session) activity.value = undefined
  })

  /** Die neue Liste darf weder eine eigene Eingabe verdrängen noch einen fehlenden Eintrag verschweigen. */
  async function checkSelection(here: number) {
    const current = draft.value
    if (!current || (dirty.value && !verifying.value)) return
    const latest = rows.value.find((row) => row.id === current.id)
    if (!latest) return missing(current.id)
    // Ein noch ungesicherter Link erhöht die Revision nicht und fehlt in der Liste.
    if (current.status.kind === 'unclear' || unread.value) return refresh(current, here)
    if (verifying.value || latest.revision !== current.revision) await rejected(current, here, 'feedback-changed')
  }

  /** Aus anderen Fenstern hinzugekommene Rückmeldungen zeigen, ohne den angefangenen Text auszutauschen. */
  async function reload() {
    const active = registration.value
    if (!active || blocked.value || saving.value || preview.value) return
    const here = dialog.session
    offers.clear()
    activity.value = 'reading'
    const result = await confirmed(() => api.feedback.list({ registration: active }))
    if (here !== dialog.session) return
    if ('reason' in result) notice.value = result.reason
    else {
      local.replaceRows(result.value)
      clearNotice()
      await checkSelection(here)
    }
    if (here === dialog.session) activity.value = undefined
  }

  function canSelect(id?: string) {
    if (blocked.value || preview.value || saving.value) return false
    return !dirty.value || (verifying.value && id && id === draft.value?.id)
  }

  async function select(id?: string) {
    if (!canSelect(id)) return false
    offers.clear()
    if (!id) {
      show()
      return true
    }
    const here = dialog.session
    activity.value = 'reading'
    const reply = await local.read(id)
    if (dialog.session !== here) return false
    try {
      if ('value' in reply) {
        local.remember(reply.value, reply.sending)
        if (draft.value?.id === id && keepText(draft.value, reply.value, reply.unsaved)) return false
        show(reply.value, reply.unsaved)
        return true
      }
      if (reply.reason === 'feedback-missing') missing(id)
      else notice.value = reply.reason
      return false
    } finally {
      activity.value = undefined
    }
  }

  const available = computed(() => !removed.value && !blocked.value && !dirty.value && !saving.value)

  const removable = computed(
    () => available.value && !sending.value && !needsRead.value && !preview.value && !unread.value
  )

  async function remove(confirmedIssue?: number) {
    const row = draft.value
    const current = registration.value
    if (!current || !row || !removable.value) return false
    if (confirmedIssue !== receipt.value?.issue.number) return false
    const here = dialog.session
    offers.clear()
    activity.value = 'removing'
    const answer = await confirmed(() =>
      api.feedback.remove({ registration: current, ref: refOf(row), ...(confirmedIssue && { confirmedIssue }) })
    )
    if (dialog.session !== here) return false
    if ('reason' in answer) {
      await rejected(row, here, answer.reason)
      if (dialog.session === here) activity.value = undefined
      return false
    }
    activity.value = undefined
    local.forget(row.id)
    show()
    return true
  }

  function edit() {
    if (blocked.value) return
    preview.value = undefined
    clearNotice()
  }

  async function previewDraft() {
    const row = draft.value
    if (!canPreview.value || !row) return
    clearNotice()
    activity.value = 'previewing'
    const here = dialog.session
    const answer = await confirmed(() => api.feedback.preview(refOf(row)), 30_000)
    if (dialog.session !== here) return
    if ('value' in answer) preview.value = answer.value
    else await rejected(row, here, answer.reason)
    if (dialog.session === here) activity.value = undefined
  }

  /** Auch ein Profilfehler kann erst beim Rückstellen des bereits gesicherten Versuchs auftreten. */
  function preserveAttempt(id: string, reason: string | undefined, sent?: Preview) {
    if (!sent || !(reason === 'unclear' || reason === 'unconfirmed' || reason?.startsWith('feedback-'))) return
    unread.value = sent.post
    rows.value = rows.value.map((item) => (item.id === id ? { ...item, state: 'unclear' } : item))
  }

  /** Eine Ablehnung kann die Revision trotzdem erhöhen. Fremden Text nie über die eigene Anzeige legen. */
  async function refresh(row: FeedbackDraft, here: number, reason?: string, sent?: Preview) {
    // Auch derselbe Versuch kann inzwischen bestätigt sein. Bei einem Lesefehler
    // zuerst die gesicherte Fassung öffnen, bevor Suche oder Entfernen möglich sind.
    if (row.status.kind === 'unclear' && !receipt.value) verifying.value = true
    const latest = await local.read(row.id)
    if (here !== dialog.session) return
    if ('reason' in latest) {
      preserveAttempt(row.id, reason, sent)
      if (latest.reason === 'feedback-missing') return missing(row.id)
      notice.value = latest.reason
      return
    }
    local.remember(latest.value, latest.sending)
    if (keepText(row, latest.value, latest.unsaved)) return
    show(latest.value, latest.unsaved)
    if (!sameFields(latest.value.fields, row.fields)) notice.value = 'feedback-changed'
    else if (!latest.sending && latest.value.status.kind !== 'published' && reason !== 'unclear') notice.value = reason
  }

  function cancelReview() {
    offers.clear()
    if (activity.value === 'checking') dialog.invalidate()
  }

  function decide(decision: FeedbackDecision) {
    if (!offers.accepts(decision)) return Promise.resolve()
    return sendOrCheck(undefined, decision)
  }

  /** Eine Suche ohne Entscheidung erteilt nie eine Zustimmung, auch bei genau einem Treffer. */
  function submit(action: 'publish' | 'check', token?: string) {
    if (action === 'check') return draft.value?.status.kind === 'unclear' ? sendOrCheck() : Promise.resolve()
    if (!preview.value || token !== preview.value.token) return Promise.resolve()
    return sendOrCheck(preview.value)
  }

  const { publish, latePost } = createFeedbackPublication(local, dialog, {
    notice,
    select,
    available: () => available.value && !offers.review.value && !preview.value,
    unread: () => !!unread.value,
    staying
  })

  async function sendOrCheck(consent?: Preview, decision?: FeedbackDecision) {
    const row = draft.value
    if (!row || !available.value || sending.value || needsRead.value) return
    const here = dialog.session
    offers.clear()
    clearNotice()
    activity.value = consent ? 'publishing' : 'checking'
    const ref = refOf(row)
    // Die Suche liest mehrere Seiten.
    const result = consent
      ? await publish(row, consent.token)
      : await confirmed(() => api.feedback.reconcile(decision ? { ...ref, decision } : ref), 120_000)
    if (dialog.session !== here) {
      if (consent) latePost(row, result)
      return
    }
    preview.value = undefined
    if ('reason' in result) await rejected(row, here, result.reason, consent)
    else received(row, result.value, decision)
    if (dialog.session === here) activity.value = undefined
  }

  function received(row: FeedbackDraft, outcome: Outcome, decision?: FeedbackDecision) {
    const { draft: next, unsaved, review } = outcome
    show(next, unsaved)
    local.remember(next)
    if (review && !receipt.value) {
      offers.offer(row, review)
      if (decision) notice.value = 'feedback-changed'
    } else if (next.status.kind === 'draft') notice.value = 'feedback-released'
  }

  async function copy() {
    const order = ++copyRevision
    const here = dialog.session
    const source = text.value
    const result = await confirmed(() => api.clipboard.writeText(copyOf(source)))
    if (order !== copyRevision || here !== dialog.session) return
    copied.value = 'ok' in result && result.ok
    return copied.value
  }

  function openIssue() {
    if (issue.value) api.app.openExternal({ url: issue.value.url })
  }

  return {
    rows: dialog.updates.rows,
    draft,
    fields,
    registration,
    recoveryReason,
    recovery,
    prepareRestart,
    restart,
    cancelRestart,
    version,
    system,
    activity,
    copied,
    reason,
    message,
    receipt,
    pendingIssues: local.pendingIssues,
    issue,
    sending,
    removed,
    dirty,
    saving,
    failure,
    preview,
    unread,
    verifying: needsRead,
    tooLarge,
    ready,
    blocked,
    locked,
    canPreview,
    state,
    text,
    open,
    close,
    dispose,
    select,
    update,
    retry,
    reload,
    remove,
    previewDraft,
    edit,
    submit,
    review: offers.review,
    decide,
    cancelReview,
    copy,
    openIssue,
    staying,
    leave,
    unsaved: local.unsaved
  }
})
