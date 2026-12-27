/**
 * Die Handler von „Die Prüfung eines Tickets lesen“ (workflow-board/79). Gelesen wird über den Dienst `reviewReading`
 * der Umgebung; hier steht nur die Form der Antwort.
 */
import type {
  boardAssignment,
  boardExtraChoices,
  boardIndependentReview,
  boardPointAsset,
  boardPointEvidence,
  boardRecheckFiles,
  boardReturnHistory,
  boardReviewDesign,
  boardReviewNotes,
  boardRunbook
} from '../../../shared/agent-api/operations/read-the-review'
import type { AbsolutePath } from '../../../shared/brands'
import type { Caller } from '../../../shared/agent-api/caller'
import type { EnvironmentServices, KernelServices } from '../../ports/environment-services'
import type { ReviewReading } from '../../ports/review-reading'
import { callerScope, type OperationHandler } from '../gate'

export interface BoardReviewHandlerParts {
  services: EnvironmentServices<Pick<KernelServices, 'reviewReading'>>
}

/** Ein Grund bleibt, wie er ist; alles andere ist der Wert. */
const valueOr = <T extends object>(answer: T) =>
  'reason' in answer
    ? (answer as Extract<T, { reason: unknown }>)
    : { ok: true as const, value: answer as Exclude<T, { reason: unknown }> }

export function boardReviewHandlers({ services }: BoardReviewHandlerParts) {
  const ask = <T>(
    { caller, scope: { environment } }: { caller: Caller; scope: { environment: AbsolutePath } },
    run: (review: ReviewReading) => Promise<T>
  ) => services.use('reviewReading', { caller, environment }, run)

  const pointEvidence: OperationHandler<typeof boardPointEvidence> = {
    scope: callerScope,
    run: (call) => ask(call, async (review) => valueOr(await review.evidence(call.input.ticket)))
  }
  const pointAsset: OperationHandler<typeof boardPointAsset> = {
    scope: callerScope,
    run: (call) =>
      ask(call, async (review) => {
        const asset = await review.asset(call.input.ticket, call.input.id)
        if ('reason' in asset) return asset
        const { data, mimeType = 'application/octet-stream' } = asset
        const bytes = Buffer.from(data.buffer, data.byteOffset, data.byteLength)
        return { ok: true, value: { mimeType, size: data.byteLength, data: bytes.toString('base64') } }
      })
  }
  const extraChoices: OperationHandler<typeof boardExtraChoices> = {
    scope: callerScope,
    run: (call) =>
      ask(call, async (review) => {
        const choices = await review.extraChoices(call.input)
        return 'reason' in choices ? choices : { ok: true, value: { choices } }
      })
  }
  const returnHistory: OperationHandler<typeof boardReturnHistory> = {
    scope: callerScope,
    run: (call) => ask(call, async (review) => valueOr(await review.returns(call.input.ticket, call)))
  }
  const recheckFiles: OperationHandler<typeof boardRecheckFiles> = {
    scope: callerScope,
    run: (call) =>
      ask(call, async (review) => {
        const files = await review.changedSince(call.input, call)
        return files && 'reason' in files ? files : { ok: true, value: { files } }
      })
  }
  const independentReview: OperationHandler<typeof boardIndependentReview> = {
    scope: callerScope,
    run: (call) => ask(call, async (review) => valueOr(await review.independent(call.input.ticket)))
  }
  const runbook: OperationHandler<typeof boardRunbook> = {
    scope: callerScope,
    run: (call) => ask(call, async (review) => valueOr(await review.runbook(call.input.ticket)))
  }
  const reviewNotes: OperationHandler<typeof boardReviewNotes> = {
    scope: callerScope,
    run: (call) => ask(call, async (review) => valueOr(await review.notes(call.input.ticket, call)))
  }
  const reviewDesign: OperationHandler<typeof boardReviewDesign> = {
    scope: callerScope,
    run: (call) =>
      ask(call, async (review) => {
        const design = await review.design(call.input.ticket)
        return design && 'reason' in design ? design : { ok: true, value: { design } }
      })
  }
  const assignment: OperationHandler<typeof boardAssignment> = {
    scope: callerScope,
    run: (call) => ask(call, async (review) => valueOr(await review.assignment(call.input.ticket)))
  }
  return {
    'board.point-evidence': pointEvidence,
    'board.point-asset': pointAsset,
    'board.extra-choices': extraChoices,
    'board.return-history': returnHistory,
    'board.recheck-files': recheckFiles,
    'board.independent-review': independentReview,
    'board.runbook': runbook,
    'board.review-notes': reviewNotes,
    'board.review-design': reviewDesign,
    'board.assignment': assignment
  } as const
}
