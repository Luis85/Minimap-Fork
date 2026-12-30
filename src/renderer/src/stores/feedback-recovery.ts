/** Anmeldung des Feedbackdialogs und einmalige Bestätigung für ein unlesbares Profil (release/08). */
import { shallowRef, watch, type ShallowRef } from 'vue'
import { api } from '../app/api'
import { answer, confirmed, type createLocalFeedback } from './feedback-drafts'
import { createFeedbackSending } from './feedback-sending'

type Activity =
  | 'loading'
  | 'preparing'
  | 'backingUp'
  | 'reading'
  | 'removing'
  | 'previewing'
  | 'publishing'
  | 'checking'
  | 'closing'
type Recovery = Extract<Awaited<ReturnType<typeof api.feedback.prepareRestart>>, { ok: true }>['value']
type RecoveryReason = Extract<Recovery, { kind: 'backup' }>['reason']

function release(registration: number) {
  return confirmed(() => api.feedback.close({ registration }))
}

export function createFeedbackDialog(
  local: ReturnType<typeof createLocalFeedback>,
  notice: ShallowRef<string | undefined>
) {
  const activity = shallowRef<Activity>()
  const updates = createFeedbackSending(local, activity)
  const recoveryReason = shallowRef<RecoveryReason>()
  const recovery = shallowRef<Recovery>()
  let session = 0

  // Ein automatisches Nachlesen kann die letzte Zustimmung noch entwerten.
  // Eine spätere, selbst gewählte Aktion darf das Fenster nicht nach vorn holen.
  let approved: (() => void) | undefined
  watch(
    activity,
    (next) => {
      if (next && !updates.automatic()) approved = undefined
    },
    { flush: 'sync' }
  )
  const staying = shallowRef(false)
  function explainStay() {
    staying.value = true
    api.app.focusWindow()
  }

  /** Eine verborgene Seite darf das Beenden nicht ohne sichtbaren Grund aufhalten. */
  async function leave(revoke: () => void, acknowledge?: () => void) {
    const here = session
    if (local.saving.value) acknowledge?.()
    const allowed = await local.leave(() => {
      revoke()
      if (approved === revoke && (activity.value || local.pendingIssues.value.length)) explainStay()
    })
    if (here !== session) return allowed
    approved = allowed ? revoke : undefined
    if (!allowed && local.unsaved()) explainStay()
    return allowed
  }

  function invalidate() {
    session++
    activity.value = undefined
  }

  function reset() {
    updates.reset()
    invalidate()
    recoveryReason.value = undefined
    recovery.value = undefined
    notice.value = undefined
    const registration = local.registration.value
    local.reset()
    if (registration) return release(registration)
  }

  function failed(result: { reason: string } | { registration: number; reason: RecoveryReason }) {
    updates.reset()
    notice.value = result.reason
    if ('registration' in result) {
      recoveryReason.value = result.reason
      local.registration.value = result.registration
    }
  }

  async function open() {
    if (activity.value || (local.registration.value && !recoveryReason.value)) return
    // Die Abmeldung gilt nur für die alte Registrierung, auch bei einer verspäteten Antwort.
    void reset()
    const here = session
    activity.value = 'loading'
    updates.listen()
    const opening = answer(() => api.feedback.open())
    const result = await confirmed(() => opening)
    const timedOut = 'reason' in result && result.reason === 'unconfirmed'
    if (session !== here || timedOut) {
      void opening.then((late) => {
        if ('value' in late) void release(late.value.registration)
        else if ('registration' in late) void release(late.registration)
      })
    }
    if (session !== here) return
    if ('value' in result) {
      local.begin(result.value)
      updates.opened()
    } else failed(result)
    activity.value = undefined
  }

  function cancelRestart() {
    recovery.value = undefined
    if (activity.value === 'preparing') invalidate()
  }

  async function prepareRestart() {
    const registration = local.registration.value
    if (!registration || !recoveryReason.value || activity.value) return
    const here = session
    recovery.value = undefined
    activity.value = 'preparing'
    const result = await confirmed(() => api.feedback.prepareRestart({ registration }))
    if (here !== session) return
    if ('reason' in result) notice.value = result.reason
    else {
      recovery.value = result.value
      if (result.value.kind === 'backup') recoveryReason.value = result.value.reason
      notice.value = recoveryReason.value
    }
    activity.value = undefined
  }

  async function restart(token: string) {
    const registration = local.registration.value
    const offer = recovery.value
    if (!registration || activity.value || offer?.kind !== 'backup' || offer.token !== token) return
    const here = session
    recovery.value = undefined
    activity.value = 'backingUp'
    const result = await confirmed(() => api.feedback.restart({ registration, token }))
    if (here !== session) return
    activity.value = undefined
    // Nach einer ausgebliebenen Bestätigung kann die Sicherung schon erfolgt sein. Nur neu lesen.
    if ('value' in result || result.reason === 'unconfirmed') await open()
    else {
      notice.value = result.reason
      if (result.reason === 'feedback-storage') recovery.value = { kind: 'move', path: offer.source }
    }
  }

  return {
    activity,
    updates,
    leave,
    staying,
    get session() {
      return session
    },
    invalidate,
    open,
    reset,
    recoveryReason,
    recovery,
    prepareRestart,
    cancelRestart,
    restart
  }
}
