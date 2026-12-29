/** Rückmeldungen im Profil. Für GitHub gelten die drei Operationen am Tor (release/08). */
import { computed, shallowRef } from 'vue'
import { defineStore } from 'pinia'
import { refOf, type FeedbackFields, type FeedbackDraft } from '../../../shared/feedback'
import { feedbackReady, feedbackText } from '../../../shared/feedback-text'
import { api } from '../app/api'
import { m } from '../composables/use-i18n'
import { copyOf, feedbackNotice, sameFields } from '../frame/feedback'
import { answer as response, confirmed, createLocalFeedback } from './feedback-drafts'

type Preview = Extract<Awaited<ReturnType<typeof api.feedback.preview>>, { ok: true }>['value']
type Outcome = Extract<Awaited<ReturnType<typeof api.feedback.publish>>, { ok: true }>['value']
type Activity = 'loading' | 'reading' | 'removing' | 'previewing' | 'publishing' | 'checking' | 'closing'

export const useFeedbackStore = defineStore('feedback', () => {
  const local = createLocalFeedback()
  const { registration, fields, draft, rows, version, dirty, saving, failure, editable } = local
  const activity = shallowRef<Activity>()
  const notice = shallowRef<string>()
  const preview = shallowRef<Preview>()
  const receipt = shallowRef<Outcome['unsaved']>()
  const copied = shallowRef<boolean>()
  let session = 0

  const ready = computed(() => feedbackReady(fields.value))
  const state = computed(() => draft.value?.status)
  const issue = computed(
    () => receipt.value?.issue ?? (state.value?.kind === 'published' ? state.value.issue : undefined)
  )
  const text = computed(() => {
    if (preview.value) return preview.value.post
    if (state.value && state.value.kind !== 'draft') return state.value.post
    return feedbackText(fields.value, version.value, api.host.id, m().feedback)
  })
  const reason = computed(() => failure.value ?? notice.value)
  const message = computed(() => feedbackNotice(reason.value, api.host.id))
  const blocked = computed(() => !!activity.value || !registration.value)
  const canPreview = computed(
    () =>
      ready.value &&
      editable.value &&
      !blocked.value &&
      !dirty.value &&
      !!draft.value &&
      !preview.value &&
      !saving.value
  )
  const locked = computed(() => blocked.value || !editable.value || !!preview.value)

  function clearNotice() {
    copied.value = undefined
    notice.value = undefined
  }

  function show(row?: FeedbackDraft) {
    clearNotice()
    preview.value = undefined
    receipt.value = undefined
    local.select(row)
  }

  async function open() {
    if (activity.value || registration.value) return
    const here = ++session
    activity.value = 'loading'
    clearNotice()
    const result = await response(() => api.feedback.open())
    if (session !== here) {
      if ('value' in result) void confirmed(() => api.feedback.close({ registration: result.value.registration }))
      return
    }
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

  /** Aus anderen Fenstern hinzugekommene Rückmeldungen zeigen, ohne den angefangenen Text auszutauschen. */
  async function reload() {
    const active = registration.value
    if (!active || blocked.value || saving.value || preview.value) return
    activity.value = 'reading'
    const result = await confirmed(() => api.feedback.list({ registration: active }))
    if (active !== registration.value) return
    activity.value = undefined
    if ('reason' in result) notice.value = result.reason
    else {
      rows.value = result.value
      clearNotice()
    }
  }

  async function select(id?: string) {
    if (blocked.value || dirty.value || preview.value || saving.value) return false
    if (!id) {
      show()
      return true
    }
    const here = session
    activity.value = 'reading'
    const reply = await local.read(id)
    if (session !== here) return false
    activity.value = undefined
    if ('value' in reply) {
      show(reply.value)
      local.remember(reply.value)
      return true
    }
    notice.value = reply.reason
    if (reply.reason === 'feedback-missing') rows.value = rows.value.filter((row) => row.id !== id)
    return false
  }

  async function remove() {
    const row = draft.value
    const current = registration.value
    if (!current || !row || blocked.value || dirty.value || saving.value || preview.value) return false
    const here = session
    activity.value = 'removing'
    const answer = await confirmed(() => api.feedback.remove({ registration: current, ref: refOf(row) }))
    if (session !== here) return false
    activity.value = undefined
    if ('reason' in answer) {
      notice.value = answer.reason
      return false
    }
    rows.value = rows.value.filter((other) => other.id !== row.id)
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
    const answer = await response(() => api.feedback.preview(refOf(row)))
    if (session !== here) return
    activity.value = undefined
    if ('value' in answer) preview.value = answer.value
    else notice.value = answer.reason
  }

  /** Eine Ablehnung kann die Revision trotzdem erhöhen. Fremden Text nie über die eigene Anzeige legen. */
  async function refresh(row: FeedbackDraft, here: number, reason: string) {
    const latest = await local.read(row.id)
    if (here !== session) return
    if ('reason' in latest) {
      notice.value = latest.reason
      return
    }
    local.remember(latest.value)
    if (!sameFields(latest.value.fields, row.fields)) {
      dirty.value = true
      failure.value = 'feedback-changed'
      return
    }
    show(latest.value)
    if (latest.value.status.kind !== 'published' && reason !== 'unclear') notice.value = reason
  }

  /** Nur die gezeigte Zustimmung aus diesem Dialog kann diesen Weg einmal nehmen. */
  async function submit(action: 'publish' | 'check') {
    const row = draft.value
    const consent = preview.value
    if (!row || blocked.value || dirty.value || saving.value) return
    if (action === 'publish' ? !consent : row.status.kind !== 'unclear') return
    const here = session
    clearNotice()
    activity.value = action === 'publish' ? 'publishing' : 'checking'
    const ref = refOf(row)
    const result = await response(() =>
      action === 'publish' && consent
        ? api.feedback.publish({ ...ref, token: consent.token })
        : api.feedback.reconcile(ref)
    )
    if (session !== here) return
    preview.value = undefined
    if ('reason' in result) await refresh(row, here, result.reason)
    else {
      const { draft: next, unsaved } = result.value
      show(next)
      local.remember(next)
      receipt.value = unsaved
      if (next.status.kind === 'draft') notice.value = 'not-found'
    }
    if (session === here) activity.value = undefined
  }

  async function copy() {
    const here = session
    const source = text.value
    const result = await confirmed(() => api.clipboard.writeText(copyOf(source)))
    if (here === session && source === text.value) copied.value = 'ok' in result && result.ok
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
    activity,
    copied,
    reason,
    message,
    receipt,
    issue,
    dirty,
    saving,
    failure,
    preview,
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
    leave: local.leave,
    unsaved: local.unsaved
  }
})
