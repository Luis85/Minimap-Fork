/** Anmeldung des Feedbackdialogs und einmalige Bestätigung für ein unlesbares Profil (release/08). */
import { shallowRef, type ShallowRef } from 'vue'
import { api } from '../app/api'
import { answer, confirmed, type createLocalFeedback } from './feedback-drafts'

type Activity = 'loading' | 'reading' | 'removing' | 'previewing' | 'publishing' | 'checking' | 'closing'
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
  const recoveryReason = shallowRef<RecoveryReason>()
  const recovery = shallowRef<Recovery>()
  let preparing = false
  let session = 0

  function invalidate() {
    session++
    activity.value = undefined
  }

  function reset() {
    invalidate()
    preparing = false
    recoveryReason.value = undefined
    recovery.value = undefined
    notice.value = undefined
    const registration = local.registration.value
    local.reset()
    if (registration) return release(registration)
  }

  function failed(result: { reason: string } | { registration: number; reason: RecoveryReason }) {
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
    if ('value' in result) local.begin(result.value)
    else failed(result)
    activity.value = undefined
  }

  function cancelRestart() {
    recovery.value = undefined
    if (preparing) {
      preparing = false
      invalidate()
    }
  }

  async function prepareRestart() {
    const registration = local.registration.value
    if (!registration || !recoveryReason.value || activity.value) return
    const here = session
    recovery.value = undefined
    preparing = true
    activity.value = 'loading'
    const result = await confirmed(() => api.feedback.prepareRestart({ registration }))
    if (here !== session) return
    preparing = false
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
    activity.value = 'loading'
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
