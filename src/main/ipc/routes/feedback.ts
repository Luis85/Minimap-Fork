/** Rückmeldungen am Fenster, auch auf der Startseite ohne Umgebung (release/08). */
import type { FeedbackService } from '../../agent-api'
import type { AppFiles } from '../../host'
import type { WindowConnection } from '../../ports/connection'
import type { Leave, PageReload } from '../../windows'
import { WindowPart, type ConnectionScope } from '../../page/connection-scope'
import { feedback as contract, type FeedbackSave } from '../../../shared/contract/feedback'
import { refOf, type FeedbackDraftFailure, type FeedbackRef } from '../../../shared/feedback'
import type { AppRouter } from '../sender'
import { askGate, type AgentOperationParts } from './agent-operations'

interface Parts {
  feedback: Pick<FeedbackService, 'drafts' | 'forget'>
  leave: Pick<Leave, 'protect' | 'release' | 'changed'>
  appFiles: Pick<AppFiles, 'info'>
  quitting(): boolean
}

const closed = { reason: 'feedback-closed' } as const
const expired = { reason: 'expired' } as const
const changed = { reason: 'feedback-changed' } as const

/**
 * Eingaben kommen in Reihenfolge, die Antworten nicht. Eine Folgeeingabe darf nur auf derselben
 * Fassung oder der gerade selbst gesicherten aufsetzen. Nach einem Konflikt ist ein neuer Bezug nötig.
 */
function writes(drafts: FeedbackService['drafts']) {
  let latest = 0
  let last: FeedbackRef | { reason: FeedbackDraftFailure } | undefined = changed
  function target(sequence: number, ref: FeedbackSave['edit']['ref']) {
    if (!ref || !('after' in ref)) return ref
    return ref.after === latest && sequence === latest + 1 ? last : changed
  }
  return ({ sequence, edit }: FeedbackSave) => {
    if (sequence <= latest) return changed
    const ref = target(sequence, edit.ref)
    latest = sequence
    if (ref && 'reason' in ref) {
      last = ref
      return ref
    }
    last = changed
    const result = drafts.save({ ref, fields: edit.fields })
    // Bei einem E/A-Fehler hat das Profil nichts ersetzt. Die nächste Eingabe darf es selbst
    // versuchen. Dabei prüft save dieselbe Revision noch einmal, auch nach einem fremden Schreibzugriff.
    if ('value' in result) last = refOf(result.value)
    else last = result.reason === 'feedback-storage' ? ref : result
    return result
  }
}

/** Eine späte Abmeldung darf weder die nächste Zustimmung noch den Schutz der nächsten Eingabe aufheben. */
function editor({ feedback, leave }: Parts, scope: ConnectionScope, sender: WindowConnection) {
  let active: { registration: number; stop: AbortController; save: ReturnType<typeof writes> } | undefined
  function dispose() {
    if (!active) return
    const { registration, stop } = active
    active = undefined
    stop.abort()
    feedback.forget(sender.id)
    leave.release(scope, registration)
  }
  return {
    dispose,
    open() {
      dispose()
      active = {
        registration: leave.protect(sender, scope),
        stop: new AbortController(),
        save: writes(feedback.drafts)
      }
      return active.registration
    },
    close(registration: number) {
      if (registration !== active?.registration) return false
      dispose()
      return true
    },
    get current() {
      return active
    }
  }
}

export function routeFeedback(
  router: AppRouter,
  parts: Parts,
  operations: AgentOperationParts,
  reload: Pick<PageReload, 'leavingPage'>
) {
  const editors = new WindowPart<ReturnType<typeof editor>>()
  const { scopeOf } = operations
  const unavailable = (sender: WindowConnection) => sender.isClosed() || sender.isCrashed()
  const current = (sender: WindowConnection) =>
    unavailable(sender) ? undefined : editors.find(scopeOf(sender))?.current
  const matches = (sender: WindowConnection, id: number) => current(sender)?.registration === id
  const preview = askGate(operations, contract.preview)
  const publish = askGate(operations, contract.publish)
  const reconcile = askGate(operations, contract.reconcile)
  const area = router.area(contract, {
    open(_input, sender) {
      const scope = scopeOf(sender)
      if (!scope.alive || unavailable(sender) || parts.quitting() || reload.leavingPage(sender)) return closed
      const list = parts.feedback.drafts.list()
      if ('reason' in list) return list
      const registration = editors.of(scope, () => editor(parts, scope, sender)).open()
      return { value: { registration, drafts: list.value, version: parts.appFiles.info().version } }
    },
    close: ({ registration }, sender) => editors.find(scopeOf(sender))?.close(registration) ?? false,
    changed({ registration }, sender) {
      if (matches(sender, registration)) parts.leave.changed(scopeOf(sender), registration)
    },
    list: ({ registration }, sender) => (matches(sender, registration) ? parts.feedback.drafts.list() : closed),
    read: ({ registration, id }, sender) => (matches(sender, registration) ? parts.feedback.drafts.read(id) : closed),
    save(input, sender) {
      const open = current(sender)
      if (!open || input.registration !== open.registration) return closed
      parts.leave.changed(scopeOf(sender), input.registration)
      return open.save(input)
    },
    remove: ({ registration, ref }, sender) =>
      matches(sender, registration) ? parts.feedback.drafts.remove(ref) : closed,
    preview(input, sender) {
      const open = current(sender)
      return open ? preview(input, sender, open.stop.signal) : expired
    },
    publish(input, sender) {
      const open = current(sender)
      return open ? publish(input, sender, open.stop.signal) : expired
    },
    reconcile(input, sender) {
      const open = current(sender)
      return open ? reconcile(input, sender, open.stop.signal) : expired
    }
  })
  return {
    dispose() {
      area.dispose()
      editors.dispose()
    }
  }
}
