/**
 * Was ein Fenster zur Prüfung eines Tickets schreibt (workflow-board/82): je Eintrag und Art eine Operation aus
 * `write-the-review.ts` am Tor, mit der Antwortform, die die Oberfläche kennt.
 *
 * Die Operationen nennen nach dem Schreiben nur das Geänderte. Wo die Oberfläche den ganzen Stand zeigt (Notizen, Belege,
 * das Ticket nach der Rücknahme), liest das Fenster ihn danach mit derselben Operation wie sonst.
 */
import type * as v from 'valibot'
import { boardPointEvidence, boardReviewNotes } from '../../../shared/agent-api/operations/read-the-review'
import * as write from '../../../shared/agent-api/operations/write-the-review'
import type { workflow } from '../../../shared/contract/workflow'
import type { OutputOf } from '../../../shared/contract/define'
import type { ReviewNoteChange } from '../../../shared/workflow/review-notes'
import type { WindowConnection } from '../../ports/connection'
import type { AgentOperationParts } from './agent-operations'
import { ticketInWindow } from './board-changes'
import { askOperation } from './gate-answers'

type Requests = Pick<
  typeof workflow,
  | 'undoQuick'
  | 'reportBug'
  | 'changePointEvidence'
  | 'chooseExtra'
  | 'saveRunbook'
  | 'changeReviewNotes'
  | 'beginAssignment'
>
type Input<Name extends keyof Requests> = v.InferOutput<Requests[Name]['input']>
type Answer<Name extends keyof Requests> = Promise<OutputOf<Requests[Name]>>
type Refused<Name extends keyof Requests> = Extract<OutputOf<Requests[Name]>, { reason: unknown }>['reason']

/** Die Gründe der Operationen in den Worten der Oberfläche; was fehlt, heißt gleich. */
const UNDO_WORDS = { expired: 'expired', 'revision-changed': 'changed', 'write-failed': 'failed' } as const
const BUG_WORDS = {
  ...{ 'revision-changed': 'changed', invalid: 'invalid', 'evidence-unreadable': 'asset', 'write-failed': 'failed' }
} as const satisfies Record<string, Refused<'reportBug'>>
const EVIDENCE_WORDS = {
  ...{ invalid: 'invalid', failed: 'failed', 'too-many-images': 'count', 'write-failed': 'failed' }
} as const satisfies Record<string, Refused<'changePointEvidence'>>
const NOTE_WORDS = {
  ...{ 'revision-changed': 'changed', invalid: 'invalid', unavailable: 'unavailable', 'write-failed': 'unavailable' }
} as const satisfies Record<string, Refused<'changeReviewNotes'>>

/** Je Art einer Änderung an Prüfnotizen ihre Operation. */
function notesOf(operations: AgentOperationParts) {
  const add = askOperation(operations, write.boardAddReviewNote)
  const edit = askOperation(operations, write.boardEditReviewNote)
  const publish = askOperation(operations, write.boardPublishReviewNote)
  const single = {
    withdraw: askOperation(operations, write.boardWithdrawObjection),
    remove: askOperation(operations, write.boardRemoveReviewNote)
  }
  const several = {
    handoff: askOperation(operations, write.boardHandOffReviewNotes),
    begin: askOperation(operations, write.boardBeginReviewNotes),
    correct: askOperation(operations, write.boardCorrectReviewNotes),
    confirm: askOperation(operations, write.boardConfirmReviewNotes),
    undoConfirm: askOperation(operations, write.boardReopenConfirmedNotes)
  }
  return (ticket: string, change: ReviewNoteChange, sender: WindowConnection) => {
    switch (change.kind) {
      case 'create':
        return add({ ticket, id: change.id, note: change.note }, sender)
      case 'edit':
        return edit({ ticket, id: change.id, version: change.version, text: change.text }, sender)
      case 'publish':
        return publish({ ticket, id: change.id, version: change.version, as: change.as }, sender)
      case 'withdraw':
      case 'remove':
        return single[change.kind]({ ticket, id: change.id, version: change.version }, sender)
      case 'handoff':
      case 'begin':
      case 'correct':
      case 'confirm':
      case 'undoConfirm':
        return several[change.kind]({ ticket, targets: change.targets }, sender)
    }
  }
}

export function reviewWriteRoutes(operations: AgentOperationParts) {
  const undo = askOperation(operations, write.boardUndoQuickAcceptance)
  const report = askOperation(operations, write.boardReportBug)
  const point = {
    text: askOperation(operations, write.boardWritePointText),
    add: askOperation(operations, write.boardAddPointAsset),
    remove: askOperation(operations, write.boardRemovePointAsset)
  }
  const choose = askOperation(operations, write.boardChooseExtra)
  const saveRunbook = askOperation(operations, write.boardSaveRunbook)
  const begin = askOperation(operations, write.boardBeginAssignment)
  const changeNotes = notesOf(operations)
  const evidenceNow = askOperation(operations, boardPointEvidence)
  const notesNow = askOperation(operations, boardReviewNotes)
  const ticketNow = ticketInWindow(operations)

  return {
    async undoQuick(token: string, sender: WindowConnection): Answer<'undoQuick'> {
      const answer = await undo({ token }, sender)
      if ('reason' in answer) return { reason: UNDO_WORDS[answer.reason] }
      const ticket = await ticketNow(answer.ticket, sender)
      return ticket ? { ticket } : { reason: 'changed' }
    },
    async reportBug({ path, hash, ...bug }: Input<'reportBug'>, sender: WindowConnection): Answer<'reportBug'> {
      const answer = await report({ ...bug, ticket: path, ticketRevision: hash }, sender)
      return 'reason' in answer ? { reason: BUG_WORDS[answer.reason] } : { path: answer.ticket }
    },
    async changePointEvidence(
      { path, pointId, revision, anchorKey, target, change }: Input<'changePointEvidence'>,
      sender: WindowConnection
    ): Answer<'changePointEvidence'> {
      const at = { ticket: path, pointId, revision, anchorKey, target }
      const write = () => {
        if (change.kind === 'text') return point.text({ ...at, text: change.text }, sender)
        if (change.kind === 'remove') return point.remove({ ...at, id: change.id }, sender)
        const { buffer, byteOffset, byteLength } = change.data
        const data = Buffer.from(buffer, byteOffset, byteLength).toString('base64')
        return point.add({ ...at, name: change.name, data }, sender)
      }
      const answer = await write()
      const now = 'reason' in answer ? answer : await evidenceNow({ ticket: path }, sender)
      return 'reason' in now ? { reason: EVIDENCE_WORDS[now.reason] } : now
    },
    chooseExtra: async ({ choice, ...scope }: Input<'chooseExtra'>, sender: WindowConnection): Answer<'chooseExtra'> =>
      !('reason' in (await choose({ ...scope, ...choice }, sender))),
    async saveRunbook({ path, version, steps }: Input<'saveRunbook'>, sender: WindowConnection): Answer<'saveRunbook'> {
      const answer = await saveRunbook({ ticket: path, version, steps }, sender)
      return 'reason' in answer ? { reason: NOTE_WORDS[answer.reason] } : { steps, version: answer.version }
    },
    async changeReviewNotes(
      { path, change }: Input<'changeReviewNotes'>,
      sender: WindowConnection
    ): Answer<'changeReviewNotes'> {
      const answer = await changeNotes(path, change, sender)
      const now = 'reason' in answer ? answer : await notesNow({ ticket: path }, sender)
      return 'reason' in now ? { reason: NOTE_WORDS[now.reason] } : now
    },
    beginAssignment: async (
      { path, hash }: Input<'beginAssignment'>,
      sender: WindowConnection
    ): Answer<'beginAssignment'> => !('reason' in (await begin({ ticket: path, revision: hash }, sender)))
  }
}
