/** Rückmeldungen am Fenster, auch auf der Startseite ohne Umgebung (release/08). */
import {
  feedbackList,
  feedbackRead,
  feedbackRemove,
  feedbackSave
} from '../../../shared/agent-api/operations/give-feedback'
import { feedback as contract } from '../../../shared/contract/feedback'
import type { FeedbackService } from '../../agent-api'
import type { AppFiles } from '../../host'
import { WindowPart, type ConnectionScope } from '../../page/connection-scope'
import type { WindowConnection } from '../../ports/connection'
import type { Leave } from '../../windows'
import type { AppRouter } from '../sender'
import { askGate, type AgentOperationParts } from './agent-operations'
import { askOperation } from './gate-answers'

interface Parts {
  feedback: Pick<FeedbackService, 'beginInput' | 'forget'>
  leave: Pick<Leave, 'protect' | 'release' | 'changed'>
  appFiles: Pick<AppFiles, 'info'>
  quitting(): boolean
}

const closed = { reason: 'feedback-closed' } as const
const expired = { reason: 'expired' } as const
const unavailable = (sender: WindowConnection) => sender.isClosed() || sender.isCrashed()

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
    open(leaving: () => boolean) {
      dispose()
      const registration = leave.protect(sender, scope)
      active = { registration, stop: new AbortController() }
      feedback.beginInput(sender.id, registration, leaving)
      return active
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

/** Nur die Wiederherstellung braucht auch nach einer Absage eine Anmeldung. */
function canRecover(reason: keyof typeof feedbackList.reasons) {
  return reason === 'feedback-corrupt' || reason === 'feedback-newer'
}

function dialogs(parts: Parts, operations: AgentOperationParts) {
  const editors = new WindowPart<ReturnType<typeof editor>>()
  const { scopeOf } = operations
  const list = askOperation(operations, feedbackList)
  const blocked = (sender: WindowConnection) =>
    !editors.alive || unavailable(sender) || parts.quitting() || scopeOf(sender).leaving
  const current = (sender: WindowConnection) =>
    unavailable(sender) ? undefined : editors.find(scopeOf(sender))?.current
  function registered(sender: WindowConnection, registration: number) {
    const active = current(sender)
    return active?.registration === registration ? active : undefined
  }

  function stillOpening(scope: ConnectionScope, sender: WindowConnection, registration: number) {
    return scope.alive && !blocked(sender) && registered(sender, registration) !== undefined
  }

  /** Die Anmeldung schützt bereits die erste Eingabe und endet auch bei einer überholten Antwort. */
  async function open(sender: WindowConnection) {
    if (blocked(sender)) return closed
    const scope = scopeOf(sender)
    if (!scope.alive) return closed
    const session = editors.of(scope, () => editor(parts, scope, sender))
    const { registration, stop } = session.open(() => blocked(sender))
    let keep = false
    try {
      const drafts = await list({}, sender, stop.signal)
      if (!stillOpening(scope, sender, registration)) return closed
      if ('reason' in drafts) {
        keep = canRecover(drafts.reason)
        return keep ? { ...drafts, registration } : drafts
      }
      const version = parts.appFiles.info().version
      keep = true
      return { value: { registration, drafts, version } }
    } finally {
      if (!keep) session.close(registration)
    }
  }
  // Die letzte lokale Eingabe darf die Seite noch sichern. Einen neuen GitHub-Auftrag darf sie nicht beginnen.
  const forGitHub = (sender: WindowConnection) => (blocked(sender) ? undefined : current(sender))
  return { editors, list, open, forGitHub, registered }
}

export function routeFeedback(router: AppRouter, parts: Parts, operations: AgentOperationParts) {
  const { scopeOf } = operations
  const { editors, list, open, forGitHub, registered } = dialogs(parts, operations)
  const read = askOperation(operations, feedbackRead)
  const save = askOperation(operations, feedbackSave)
  const remove = askOperation(operations, feedbackRemove)
  const prepareRestart = askGate(operations, contract.prepareRestart)
  const restart = askGate(operations, contract.restart)
  const preview = askGate(operations, contract.preview)
  const publish = askGate(operations, contract.publish)
  const reconcile = askGate(operations, contract.reconcile)
  const area = router.area(contract, {
    open: (_input, sender) => open(sender),
    close: ({ registration }, sender) => editors.find(scopeOf(sender))?.close(registration) ?? false,
    changed({ registration }, sender) {
      if (registered(sender, registration)) parts.leave.changed(scopeOf(sender), registration)
    },
    async list({ registration }, sender) {
      const active = registered(sender, registration)
      if (!active) return closed
      const value = await list({}, sender, active.stop.signal)
      return 'reason' in value ? value : { value }
    },
    async read({ registration, id }, sender) {
      const active = registered(sender, registration)
      if (!active) return closed
      const row = await read({ id }, sender, active.stop.signal)
      if ('reason' in row) return row
      return { value: row.draft, ...(row.unsaved && { unsaved: row.unsaved }) }
    },
    async save(input, sender) {
      const active = registered(sender, input.registration)
      if (!active) return closed
      parts.leave.changed(scopeOf(sender), input.registration)
      const value = await save(input, sender, active.stop.signal)
      return 'reason' in value ? value : { value }
    },
    async remove({ registration, ...input }, sender) {
      const active = registered(sender, registration)
      if (!active) return closed
      const value = await remove(input, sender, active.stop.signal)
      return value === true ? { value } : value
    },
    prepareRestart(input, sender) {
      const active = registered(sender, input.registration)
      return active ? prepareRestart(input, sender, active.stop.signal) : expired
    },
    restart(input, sender) {
      const active = registered(sender, input.registration)
      return active ? restart(input, sender, active.stop.signal) : expired
    },
    preview(input, sender) {
      const active = forGitHub(sender)
      return active ? preview(input, sender, active.stop.signal) : expired
    },
    publish(input, sender) {
      // Vor dem POST entzieht feedback.forget beim Schließen die Zustimmung. Danach darf der
      // Dialog die Antwort nicht mehr abschneiden. Das Tor bindet den Aufruf weiter an die Seite.
      return forGitHub(sender) ? publish(input, sender) : expired
    },
    reconcile(input, sender) {
      const active = forGitHub(sender)
      return active ? reconcile(input, sender, active.stop.signal) : expired
    }
  })
  return {
    dispose() {
      area.dispose()
      editors.dispose()
    }
  }
}
