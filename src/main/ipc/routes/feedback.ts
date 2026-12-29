/** Rückmeldungen am Fenster, auch auf der Startseite ohne Umgebung (release/08). */
import type { FeedbackService } from '../../agent-api'
import type { WindowConnection } from '../../ports/connection'
import type { Leave, PageReload } from '../../windows'
import { WindowPart, type ConnectionScope } from '../../page/connection-scope'
import { feedback as contract } from '../../../shared/contract/feedback'
import type { AppRouter } from '../sender'
import { askGate, type AgentOperationParts } from './agent-operations'

interface Parts {
  feedback: Pick<FeedbackService, 'drafts' | 'forget'>
  leave: Pick<Leave, 'protect' | 'release'>
  quitting(): boolean
}

const closed = { reason: 'feedback-closed' } as const
const expired = { reason: 'expired' } as const

/** Eine späte Abmeldung darf weder die nächste Zustimmung noch den Schutz der nächsten Eingabe aufheben. */
function editor({ feedback, leave }: Parts, scope: ConnectionScope, sender: WindowConnection) {
  let active: { registration: number; stop: AbortController } | undefined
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
      active = { registration: leave.protect(sender, scope), stop: new AbortController() }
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
      return { value: { registration, drafts: list.value } }
    },
    close: ({ registration }, sender) => editors.find(scopeOf(sender))?.close(registration) ?? false,
    list: ({ registration }, sender) => (matches(sender, registration) ? parts.feedback.drafts.list() : closed),
    read: ({ registration, id }, sender) => (matches(sender, registration) ? parts.feedback.drafts.read(id) : closed),
    save: ({ registration, edit }, sender) =>
      matches(sender, registration) ? parts.feedback.drafts.save(edit) : closed,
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
