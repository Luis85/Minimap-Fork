/** Rückmeldungen (release/08). Das Tor lässt nur den Menschen durch, die Zustimmung gehört zu einem Fenster. */
import type * as v from 'valibot'
import type { AgentCall, ReasonOf } from '../../../shared/agent-api/define-operation'
import type {
  feedbackList,
  feedbackRead,
  feedbackSave,
  feedbackRemove,
  feedbackPrepareRestart,
  feedbackRestart,
  feedbackPreview,
  feedbackPublish,
  feedbackReconcile
} from '../../../shared/agent-api/operations/give-feedback'
import type { ConnectionId } from '../../../shared/brands'
import type { FeedbackService } from '../feedback-service'
import { callerScopeNow, type OperationHandler } from '../gate'

export interface FeedbackHandlerParts {
  feedback?: FeedbackService | undefined
}

type Reply<Op extends AgentCall> = { value: v.InferInput<Op['output']> } | { reason: ReasonOf<Op> }
type Request<Op extends AgentCall> = (
  service: FeedbackService,
  window: ConnectionId,
  input: v.InferOutput<Op['input']>,
  signal: AbortSignal
) => Reply<Op> | Promise<Reply<Op>>

export function feedbackHandlers({ feedback }: FeedbackHandlerParts) {
  function atWindow<Op extends AgentCall & { readonly wholeProfile: true }>(ask: Request<Op>): OperationHandler<Op> {
    return {
      scope: callerScopeNow,
      async run({ caller, input, signal }) {
        if (!('window' in caller) || !caller.window || !feedback) return { reason: 'no-window' }
        // Der Aufruf selbst erfolgt vor dem ersten Warten. Auch die nächste Eingabe darf sofort folgen.
        const reply = await ask(feedback, caller.window, input, signal)
        return 'reason' in reply ? reply : { ok: true, value: reply.value }
      }
    }
  }

  return {
    'feedback.list': atWindow<typeof feedbackList>((service) => service.drafts.list()),
    'feedback.read': atWindow<typeof feedbackRead>((service, _window, { id }) => {
      const row = service.drafts.read(id)
      if ('reason' in row) return row
      return { value: { draft: row.value, ...(row.unsaved && { unsaved: row.unsaved }) } }
    }),
    'feedback.save': atWindow<typeof feedbackSave>((service, window, input) => service.saveInput(window, input)),
    'feedback.remove': atWindow<typeof feedbackRemove>((service, _window, { ref, confirmedIssue }) =>
      service.drafts.remove(ref, confirmedIssue)
    ),
    'feedback.prepare-restart': atWindow<typeof feedbackPrepareRestart>((service, window, { registration }) =>
      service.hasInput(window, registration) ? service.prepareRestart(window) : { reason: 'expired' }
    ),
    'feedback.restart': atWindow<typeof feedbackRestart>((service, window, { registration, token }) =>
      service.hasInput(window, registration) ? service.restart(window, token) : { reason: 'expired' }
    ),
    'feedback.preview': atWindow<typeof feedbackPreview>((service, window, input, signal) =>
      service.preview(window, input, signal)
    ),
    'feedback.publish': atWindow<typeof feedbackPublish>((service, window, input, signal) =>
      service.publish(window, input, signal)
    ),
    'feedback.reconcile': atWindow<typeof feedbackReconcile>((service, window, input, signal) =>
      service.reconcile(window, input, signal)
    )
  } as const
}
