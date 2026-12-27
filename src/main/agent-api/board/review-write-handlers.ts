/**
 * Die Handler von „Zur Prüfung eines Tickets schreiben“ (workflow-board/82) über die Dienste `reviewWriting` und
 * `quickAcceptance` der geprüften Umgebung. Hier steht nur, wie Eingaben zu Änderungen werden und ihre Gründe heißen. Was
 * nur der Mensch auslöst, entscheidet das Tor am Merkmal der Operation.
 */
import { randomUUID } from 'node:crypto'
import type * as v from 'valibot'
import type { AgentCall } from '../../../shared/agent-api/define-operation'
import type * as ops from '../../../shared/agent-api/operations/write-the-review'
import { samePoint, type EvidenceChange } from '../../../shared/workflow/point-evidence'
import type { ReviewNoteChange } from '../../../shared/workflow/review-notes'
import type { EnvironmentServices, KernelServices } from '../../ports/environment-services'
import type { ReviewWriting } from '../../ports/review-writing'
import { callerScope, type OperationHandler } from '../gate'

export interface BoardReviewWriteHandlerParts {
  services: EnvironmentServices<Pick<KernelServices, 'reviewWriting' | 'quickAcceptance'>>
}

/** Operationen mit derselben Eingabe; nur ihre Kennung ist eine andere. */
type OnSeveral =
  | typeof ops.boardBeginReviewNotes
  | typeof ops.boardCorrectReviewNotes
  | typeof ops.boardHandOffReviewNotes
  | typeof ops.boardConfirmReviewNotes
  | typeof ops.boardReopenConfirmedNotes
type OnOne = typeof ops.boardWithdrawObjection | typeof ops.boardRemoveReviewNote

const CHANGED = { reason: 'revision-changed' } as const
const FAILED = { reason: 'write-failed' } as const

interface Refusal {
  reason: string
}
type PointInput = Pick<EvidenceChange, 'pointId' | 'revision' | 'anchorKey' | 'target'> & { ticket: string }

/** Warum ein Beleg nicht gespeichert ist, in den Worten der Operationen. */
function evidenceRefused({ reason }: Extract<Awaited<ReturnType<ReviewWriting['changeEvidence']>>, Refusal>) {
  if (reason === 'outside-scope') return { reason }
  return reason === 'invalid' || reason === 'size' ? { reason: 'invalid' as const } : FAILED
}

export function boardReviewWriteHandlers({ services }: BoardReviewWriteHandlerParts) {
  /** Ein Handler über dem Dienst der geprüften Umgebung. */
  const over = <Op extends AgentCall>(
    run: (
      review: ReviewWriting,
      input: v.InferOutput<Op['input']>,
      call: { signal: AbortSignal }
    ) => Promise<Awaited<ReturnType<OperationHandler<Op>['run']>>>
  ): OperationHandler<Op> => ({
    scope: callerScope,
    run: ({ caller, scope: { environment }, input, signal }) =>
      services.use('reviewWriting', { caller, environment }, (review) => run(review, input, { signal }))
  })

  const evidence = (
    review: ReviewWriting,
    { ticket, pointId, revision, anchorKey, target }: PointInput,
    change: EvidenceChange['change']
  ) => review.changeEvidence({ path: ticket, pointId, revision, anchorKey, target, change })

  /** Ändert Prüfnotizen; die Antwort nennt nur die, um die es ging, eine entfernte also nicht. */
  async function changeNotes(
    review: ReviewWriting,
    ticket: string,
    change: ReviewNoteChange,
    ids: readonly string[],
    call: { signal: AbortSignal }
  ) {
    const reply = await review.changeNotes(ticket, change, call)
    if ('reason' in reply) return reply.reason === 'changed' ? CHANGED : { reason: reply.reason }
    const notes = reply.notes.filter(({ id }) => ids.includes(id))
    return {
      ok: true as const,
      value: { notes: notes.map(({ id, version, kind, status }) => ({ id, version, kind, status })) }
    }
  }
  /** Eine Art, die mehrere Notizen zugleich nimmt; sie gelingt für alle oder für keine. */
  const several = <Op extends OnSeveral>(kind: Extract<ReviewNoteChange, { targets: unknown }>['kind']) =>
    over<typeof ops.boardBeginReviewNotes>((review, { ticket, targets }, call) => {
      const ids = targets.map(({ id }) => id)
      return changeNotes(review, ticket, { kind, targets }, ids, call)
    }) as unknown as OperationHandler<Op>
  /** Eine Art, die eine Notiz nimmt und sonst nichts. */
  const single = <Op extends OnOne>(kind: 'withdraw' | 'remove') =>
    over<typeof ops.boardWithdrawObjection>((review, { ticket, id, version }, call) =>
      changeNotes(review, ticket, { kind, id, version }, [id], call)
    ) as unknown as OperationHandler<Op>

  const undoQuickAcceptance: OperationHandler<typeof ops.boardUndoQuickAcceptance> = {
    scope: callerScope,
    run: ({ caller, scope: { environment }, input }) =>
      services.use('quickAcceptance', { caller, environment }, async (quick) => {
        const reply = await quick.undo(input.token)
        if ('ticket' in reply) {
          const { path, status, hash } = reply.ticket
          return { ok: true, value: { ticket: path, status, revision: hash } }
        }
        if (reply.reason === 'expired') return { reason: 'expired' }
        return reply.reason === 'changed' ? CHANGED : FAILED
      })
  }

  return {
    'board.undo-quick-acceptance': undoQuickAcceptance,
    'board.report-bug': over<typeof ops.boardReportBug>(async (review, { ticket, ticketRevision, ...bug }) => {
      const reply = await review.reportBug({ ...bug, path: ticket, hash: ticketRevision })
      if ('path' in reply) return { ok: true, value: { ticket: reply.path } }
      switch (reply.reason) {
        case 'changed':
          return CHANGED
        case 'asset':
          return { reason: 'evidence-unreadable' }
        case 'failed':
          return FAILED
        case 'invalid':
        case 'outside-scope':
        case 'credential-file':
          return { reason: reply.reason }
      }
    }),
    'board.write-point-text': over<typeof ops.boardWritePointText>(async (review, input) => {
      const reply = await evidence(review, input, { kind: 'text', text: input.text })
      return 'reason' in reply ? evidenceRefused(reply) : { ok: true, value: {} }
    }),
    'board.add-point-asset': over<typeof ops.boardAddPointAsset>(async (review, input) => {
      const data = new Uint8Array(Buffer.from(input.data, 'base64'))
      const reply = await evidence(review, input, { kind: 'add', name: input.name, data })
      if ('reason' in reply) return reply.reason === 'count' ? { reason: 'too-many-images' } : evidenceRefused(reply)
      // `entries` ist der Stand gleich nach diesem Schreiben: Der neue Beleg steht am Ende seines Punkts.
      const added = reply.entries.findLast((entry) => samePoint(entry, input) && entry.target === input.target)
      const asset = added?.files.at(-1)
      return asset ? { ok: true, value: { id: asset.id, src: asset.src } } : FAILED
    }),
    'board.remove-point-asset': over<typeof ops.boardRemovePointAsset>(async (review, input) => {
      const reply = await evidence(review, input, { kind: 'remove', id: input.id })
      return 'reason' in reply ? evidenceRefused(reply) : { ok: true, value: {} }
    }),
    'board.choose-extra': over<typeof ops.boardChooseExtra>(async (review, input) => {
      const { ticket, worktree, head, assignment, ...choice } = input
      const reply = await review.chooseExtra({ ticket, worktree, head, assignment }, choice)
      if (reply === 'saved') return { ok: true, value: {} }
      return reply.reason === 'failed' ? FAILED : { reason: reply.reason }
    }),
    'board.save-runbook': over<typeof ops.boardSaveRunbook>(async (review, { ticket, version, steps }) => {
      const reply = await review.saveRunbook(ticket, version, steps)
      if (!('reason' in reply)) return { ok: true, value: { version: reply.version } }
      if (reply.reason === 'changed') return CHANGED
      return reply.reason === 'failed' ? FAILED : { reason: reply.reason }
    }),
    'board.begin-assignment': over<typeof ops.boardBeginAssignment>(async (review, { ticket, revision }) => {
      const reply = await review.beginAssignment(ticket, revision)
      if (!('reason' in reply)) return { ok: true, value: reply }
      if (reply.reason === 'changed') return CHANGED
      return reply.reason === 'failed' ? FAILED : { reason: reply.reason }
    }),
    'board.begin-review-notes': several<typeof ops.boardBeginReviewNotes>('begin'),
    'board.correct-review-notes': several<typeof ops.boardCorrectReviewNotes>('correct'),
    'board.add-review-note': over<typeof ops.boardAddReviewNote>(async (review, { ticket, note, ...given }, call) => {
      const id = given.id ?? randomUUID()
      const reply = await changeNotes(review, ticket, { kind: 'create', id, note }, [id], call)
      // Eine neue Notiz hat keine Fassung, die eine andere sein könnte.
      return 'reason' in reply && reply.reason === 'revision-changed' ? { reason: 'unavailable' } : reply
    }),
    'board.edit-review-note': over<typeof ops.boardEditReviewNote>((review, { ticket, ...input }, call) =>
      changeNotes(review, ticket, { kind: 'edit', ...input }, [input.id], call)
    ),
    'board.publish-review-note': over<typeof ops.boardPublishReviewNote>((review, { ticket, ...input }, call) =>
      changeNotes(review, ticket, { kind: 'publish', ...input }, [input.id], call)
    ),
    'board.withdraw-objection': single<typeof ops.boardWithdrawObjection>('withdraw'),
    'board.remove-review-note': single<typeof ops.boardRemoveReviewNote>('remove'),
    'board.hand-off-review-notes': several<typeof ops.boardHandOffReviewNotes>('handoff'),
    'board.confirm-review-notes': several<typeof ops.boardConfirmReviewNotes>('confirm'),
    'board.reopen-confirmed-notes': several<typeof ops.boardReopenConfirmedNotes>('undoConfirm')
  } as const
}
