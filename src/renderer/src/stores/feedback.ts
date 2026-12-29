/** Rückmeldungen im Profil. Für GitHub gelten die drei Operationen am Tor (release/08). */
import { computed, shallowRef, watch } from 'vue'
import { defineStore } from 'pinia'
import { feedbackTooLong, refOf, type FeedbackFields, type FeedbackDraft } from '../../../shared/feedback'
import { feedbackReady, feedbackText } from '../../../shared/feedback-text'
import { api } from '../app/api'
import { m } from '../composables/use-i18n'
import { copyOf, feedbackNotice, sameFields } from '../frame/feedback'
import { answer as response, confirmed, createLocalFeedback } from './feedback-drafts'

type Preview = Extract<Awaited<ReturnType<typeof api.feedback.preview>>, { ok: true }>['value']
type Outcome = Extract<Awaited<ReturnType<typeof api.feedback.publish>>, { ok: true }>['value']
type Receipt = NonNullable<Outcome['unsaved']>
type Activity = 'loading' | 'reading' | 'removing' | 'previewing' | 'publishing' | 'checking' | 'closing'

export const useFeedbackStore = defineStore('feedback', () => {
  const local = createLocalFeedback()
  const { registration, fields, draft, rows, version, dirty, saving, failure, editable } = local
  const activity = shallowRef<Activity>()
  // Nur die Antwort auf den gerade laufenden Aufruf darf ein verborgenes Fenster zurückholen.
  let approvedWhileBusy: (() => void) | undefined
  watch(activity, () => (approvedWhileBusy = undefined), { flush: 'sync' })
  const notice = shallowRef<string>()
  const staying = shallowRef(false)
  const preview = shallowRef<Preview>()
  const receipt = shallowRef<Receipt>()
  const receipts = new Map<string, { revision: number; link: Receipt }>()
  const unread = shallowRef<Preview['post']>()
  // Erst nachlesen, ob ein anderes Fenster genau diesen Text schon gesendet hat.
  const verifying = shallowRef(false)
  const copied = shallowRef<boolean>()
  let copyRevision = 0
  let session = 0

  const ready = computed(() => feedbackReady(fields.value))
  const system = computed(() => m().feedback.systems[api.host.id])
  // Nach dem Klick ist die alte Fassung kein Beweis mehr für den Versandstand.
  const state = computed<FeedbackDraft['status'] | undefined>(() =>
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
  const blocked = computed(() => !!activity.value || !registration.value)
  const tooLarge = computed(() => feedbackTooLong(text.value))
  const locked = computed(
    () => blocked.value || !editable.value || !!preview.value || !!unread.value || verifying.value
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

  function show(row?: FeedbackDraft, unsaved?: Receipt) {
    if (row?.id !== draft.value?.id) forgetCopy()
    clearNotice()
    verifying.value = false
    preview.value = undefined
    unread.value = undefined
    if (row && unsaved) receipts.set(row.id, { revision: row.revision, link: unsaved })
    const known = row && receipts.get(row.id)
    if (row && known && (row.status.kind !== 'unclear' || row.revision !== known.revision)) receipts.delete(row.id)
    receipt.value = row && receipts.get(row.id)?.link
    local.select(row)
  }

  async function open() {
    if (activity.value || registration.value) return
    const here = ++session
    activity.value = 'loading'
    clearNotice()
    const opening = response(() => api.feedback.open())
    const result = await confirmed(() => opening)
    if (session !== here || ('reason' in result && result.reason === 'unconfirmed')) {
      // Kommt die Registrierung erst nach dem Schließen oder der Frist an, nur diese abmelden.
      void opening.then((late) => {
        if ('value' in late) void confirmed(() => api.feedback.close({ registration: late.value.registration }))
      })
    }
    if (session !== here) return
    activity.value = undefined
    if ('reason' in result) notice.value = result.reason
    else local.begin(result.value)
  }

  /** Beendet auch eine ausstehende Kontoabfrage oder einen laufenden Versand. Der Versandstand bleibt im Profil. */
  async function dispose() {
    session++
    const current = registration.value
    activity.value = undefined
    local.reset()
    show()
    if (current) await confirmed(() => api.feedback.close({ registration: current }))
  }

  async function close(discard = false) {
    if (activity.value === 'closing') return false
    // Eine Verwerfensfrage unterbricht das Nachlesen nicht und entsperrt die Felder nicht vorzeitig.
    if (!discard && dirty.value && !saving.value) return false
    const here = session
    activity.value = 'closing'
    const saved = await local.settled()
    if (session !== here) return false
    if (!saved && !discard) {
      activity.value = undefined
      return false
    }
    await dispose()
    return true
  }

  function explainStay() {
    staying.value = true
    api.app.focusWindow()
  }

  /** Eine verborgene Seite darf das Beenden nicht ohne sichtbaren Grund aufhalten. */
  async function leave(revoke: () => void, acknowledge?: () => void) {
    const here = session
    if (saving.value) acknowledge?.()
    const allowed = await local.leave(() => {
      revoke()
      if (approvedWhileBusy === revoke) explainStay()
    })
    if (here !== session) return allowed
    approvedWhileBusy = allowed && activity.value ? revoke : undefined
    if (!allowed && local.unsaved()) explainStay()
    return allowed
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
    rows.value = rows.value.filter((row) => row.id !== id)
    receipts.delete(id)
    const current = draft.value
    if (current?.id === id && current.status.kind === 'draft' && !unread.value) {
      verifying.value = false
      local.conflict('feedback-missing')
    } else notice.value = current?.id === id ? 'feedback-removed' : 'feedback-gone'
  }

  /** Bei gleicher Kennung kann der angezeigte Text inzwischen nur noch in diesem Fenster stehen. */
  function keepText(row: FeedbackDraft, latest: FeedbackDraft) {
    if (row.status.kind !== 'draft' || sameFields(latest.fields, row.fields)) return false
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
      if (row.status.kind === 'draft') {
        verifying.value = true
        local.conflict('unconfirmed')
      }
      await refresh(row, here, reason)
    } else if (sent || reason === 'unconfirmed' || activity.value === 'checking') {
      await refresh(row, here, reason, sent)
    } else notice.value = reason
  }

  /** Die neue Liste darf weder eine eigene Eingabe verdrängen noch einen fehlenden Eintrag verschweigen. */
  async function checkSelection(here: number) {
    const current = draft.value
    if (!current || (dirty.value && !verifying.value)) return
    const latest = rows.value.find((row) => row.id === current.id)
    if (!latest) return missing(current.id)
    if (!unread.value && (verifying.value || latest.revision !== current.revision))
      await rejected(current, here, 'feedback-changed')
  }

  /** Aus anderen Fenstern hinzugekommene Rückmeldungen zeigen, ohne den angefangenen Text auszutauschen. */
  async function reload() {
    const active = registration.value
    if (!active || blocked.value || saving.value || preview.value) return
    const here = session
    activity.value = 'reading'
    const result = await confirmed(() => api.feedback.list({ registration: active }))
    if (here !== session) return
    if ('reason' in result) notice.value = result.reason
    else {
      rows.value = result.value
      clearNotice()
      await checkSelection(here)
    }
    if (here === session) activity.value = undefined
  }

  async function select(id?: string) {
    if (blocked.value || preview.value || saving.value) return false
    if (dirty.value && !(verifying.value && id && id === draft.value?.id)) return false
    if (!id) {
      show()
      return true
    }
    const here = session
    activity.value = 'reading'
    const reply = await local.read(id)
    if (session !== here) return false
    try {
      if ('value' in reply) {
        local.remember(reply.value)
        if (draft.value?.id === id && keepText(draft.value, reply.value)) return false
        show(reply.value)
        return true
      }
      if (reply.reason === 'feedback-missing') missing(id)
      else notice.value = reply.reason
      return false
    } finally {
      activity.value = undefined
    }
  }

  async function remove() {
    const row = draft.value
    const current = registration.value
    if (!current || !row || blocked.value || dirty.value || saving.value) return false
    if (removed.value || preview.value || unread.value) return false
    const here = session
    activity.value = 'removing'
    const answer = await confirmed(() => api.feedback.remove({ registration: current, ref: refOf(row) }))
    if (session !== here) return false
    if ('reason' in answer) {
      await rejected(row, here, answer.reason)
      if (session === here) activity.value = undefined
      return false
    }
    activity.value = undefined
    rows.value = rows.value.filter((other) => other.id !== row.id)
    receipts.delete(row.id)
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
    const here = session
    const answer = await confirmed(() => api.feedback.preview(refOf(row)), 30_000)
    if (session !== here) return
    if ('value' in answer) preview.value = answer.value
    else await rejected(row, here, answer.reason)
    if (session === here) activity.value = undefined
  }

  /** Eine Ablehnung kann die Revision trotzdem erhöhen. Fremden Text nie über die eigene Anzeige legen. */
  async function refresh(row: FeedbackDraft, here: number, reason: string, sent?: Preview) {
    const latest = await local.read(row.id)
    if (here !== session) return
    if ('reason' in latest) {
      // Auch ein Profilfehler kann erst beim Rückstellen des bereits gesicherten Versuchs auftreten.
      if (sent && (reason === 'unclear' || reason === 'unconfirmed' || reason.startsWith('feedback-'))) {
        unread.value = sent.post
        rows.value = rows.value.map((item) => (item.id === row.id ? { ...item, state: 'unclear' } : item))
      }
      if (latest.reason === 'feedback-missing') return missing(row.id)
      notice.value = latest.reason
      return
    }
    local.remember(latest.value)
    if (keepText(row, latest.value)) return
    if (!sameFields(latest.value.fields, row.fields)) {
      // Im schreibgeschützten Abgleich gibt es keine eigene Änderung zu retten.
      show(latest.value)
      notice.value = 'feedback-changed'
      return
    }
    show(latest.value)
    if (!sent && (reason === 'feedback-changed' || reason === 'feedback-locked')) return
    if (latest.value.status.kind !== 'published' && reason !== 'unclear') notice.value = reason
  }

  /** Nur die gezeigte Zustimmung aus diesem Dialog kann diesen Weg einmal nehmen. */
  async function submit(action: 'publish' | 'check', token?: string) {
    const row = draft.value
    const consent = preview.value
    if (!row || removed.value || blocked.value || dirty.value || saving.value) return
    if (action === 'publish' ? !consent || token !== consent.token : row.status.kind !== 'unclear') return
    const here = session
    clearNotice()
    activity.value = action === 'publish' ? 'publishing' : 'checking'
    const ref = refOf(row)
    // Beim Senden können zwei gh-Aufrufe je 25 Sekunden brauchen. Die Suche liest mehrere Seiten.
    const result = await confirmed(
      () =>
        action === 'publish' && consent
          ? api.feedback.publish({ ...ref, token: consent.token })
          : api.feedback.reconcile(ref),
      action === 'publish' ? 60_000 : 120_000
    )
    if (session !== here) return
    preview.value = undefined
    if ('reason' in result) await rejected(row, here, result.reason, consent)
    else {
      const { draft: next, unsaved } = result.value
      show(next, unsaved)
      local.remember(next)
      if (next.status.kind === 'draft') notice.value = 'not-found'
    }
    if (session === here) activity.value = undefined
  }

  async function copy() {
    const order = ++copyRevision
    const here = session
    const source = text.value
    const result = await confirmed(() => api.clipboard.writeText(copyOf(source)))
    if (order !== copyRevision || here !== session) return
    copied.value = 'ok' in result && result.ok
    return copied.value
  }

  function openIssue() {
    if (issue.value) api.app.openExternal({ url: issue.value.url })
  }

  return {
    rows,
    draft,
    fields,
    registration,
    version,
    system,
    activity,
    copied,
    reason,
    message,
    receipt,
    issue,
    removed,
    dirty,
    saving,
    failure,
    preview,
    unread,
    verifying,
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
    copy,
    openIssue,
    staying,
    leave,
    unsaved: local.unsaved
  }
})
