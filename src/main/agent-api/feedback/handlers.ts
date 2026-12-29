/** Rückmeldungen (release/08). Das Tor lässt nur den Menschen durch, die Zustimmung gehört zu einem Fenster. */
import type {
  feedbackPreview,
  feedbackPublish,
  feedbackReconcile
} from '../../../shared/agent-api/operations/give-feedback'
import type { FeedbackService } from '../feedback-service'
import { callerScope, type OperationHandler } from '../gate'

export interface FeedbackHandlerParts {
  feedback?: Pick<FeedbackService, 'preview' | 'publish' | 'reconcile'> | undefined
}

export function feedbackHandlers({ feedback }: FeedbackHandlerParts) {
  const preview: OperationHandler<typeof feedbackPreview> = {
    scope: callerScope,
    async run({ caller, input, signal }) {
      if (!('window' in caller) || !caller.window || !feedback) return { reason: 'no-window' }
      const reply = await feedback.preview(caller.window, input, signal)
      return 'reason' in reply ? reply : { ok: true, value: reply.value }
    }
  }
  const publish: OperationHandler<typeof feedbackPublish> = {
    scope: callerScope,
    async run({ caller, input, signal }) {
      if (!('window' in caller) || !caller.window || !feedback) return { reason: 'no-window' }
      const reply = await feedback.publish(caller.window, input, signal)
      return 'reason' in reply ? reply : { ok: true, value: reply.value }
    }
  }
  const reconcile: OperationHandler<typeof feedbackReconcile> = {
    scope: callerScope,
    async run({ caller, input, signal }) {
      if (!('window' in caller) || !caller.window || !feedback) return { reason: 'no-window' }
      const reply = await feedback.reconcile(input, signal)
      return 'reason' in reply ? reply : { ok: true, value: reply.value }
    }
  }
  return { 'feedback.preview': preview, 'feedback.publish': publish, 'feedback.reconcile': reconcile } as const
}
