/**
 * Was ein Fenster an Tickets ändert (workflow-board/72): `workflow.update` fragt je Art der Änderung ihre Operation am
 * Tor, `workflow.create-ticket` fragt `board.create-ticket`. Beide behalten die Antwortform, die die Oberfläche kennt.
 *
 * Die Operationen nennen ein geändertes Ticket nur mit Pfad, Status, Spalte und Stand. Das Fenster setzt es gleich auf
 * seine Karte und liest es dafür danach aus `board.watch`, dem Strom, aus dem es sein Board zeigt.
 */
import type * as v from 'valibot'
import * as change from '../../../shared/agent-api/operations/change-a-ticket'
import type { AgentCall } from '../../../shared/agent-api/define-operation'
import type { RefusalDetail } from '../../../shared/agent-api/refusal-detail'
import { boardWatch } from '../../../shared/agent-api/operations/watch-the-board'
import { boardCreateTicket, boardMoveTicket } from '../../../shared/agent-api/operations/work-with-the-board'
import type { workflow } from '../../../shared/contract/workflow'
import { fileProblem } from '../../../shared/file-problem'
import { ticketLocation } from '../../../shared/workflow/markdown'
import type { BoardTicketChange, CreateResult, Ticket, TicketWriteResult } from '../../../shared/workflow/model'
import type { WindowConnection } from '../../ports/connection'
import { windowSnapshot, type AgentOperationParts } from './agent-operations'
import { askExplained } from './gate-answers'

type Update = v.InferOutput<typeof workflow.update.input>
type NewTicket = v.InferOutput<typeof workflow.createTicket.input>
type Refusal = Extract<TicketWriteResult, { kind: 'refused' }>['reason']
type Asked = { value: unknown } | { reason: string; detail: RefusalDetail | undefined }
type At = { ticket: string; revision: string }
type Kind = BoardTicketChange['kind']
/** Je Art der Änderung ihre Operation. */
type Asks = {
  [K in Kind]: (at: At, change: Extract<BoardTicketChange, { kind: K }>, sender: WindowConnection) => Promise<Asked>
}

/** Die Gründe der Operationen in den Worten der Oberfläche. */
const REFUSALS: Readonly<Record<string, Refusal>> = {
  'blockers-open': 'blocked',
  'criteria-open': 'criteria',
  'ticket-closed': 'closed',
  'column-refused': 'column',
  'in-triage': 'triage',
  'outside-scope': 'outside',
  unsupported: 'unsupported',
  'criterion-not-found': 'gone',
  'too-many-references': 'limit',
  'feature-sunset': 'sunset'
}

function changesOf(operations: AgentOperationParts): Asks {
  /** Eine Operation, die außer Ticket und Stand die Felder nimmt, die `more` aus der Änderung macht. */
  function to<Op extends AgentCall, K extends Kind>(
    operation: Op,
    more: (change: Extract<BoardTicketChange, { kind: K }>) => Omit<v.InferOutput<Op['input']>, keyof At>
  ) {
    const ask = askExplained<Op>(operations, operation)
    return (at: At, one: Extract<BoardTicketChange, { kind: K }>, sender: WindowConnection): Promise<Asked> =>
      ask({ ...at, ...more(one) } as v.InferOutput<Op['input']>, sender)
  }
  const none = () => ({})
  const setStatus = to<typeof change.boardSetStatus, 'status'>(change.boardSetStatus, ({ status }) => ({ status }))
  const move = askExplained(operations, boardMoveTicket)
  return {
    stage: to<typeof boardMoveTicket, 'stage'>(boardMoveTicket, ({ stage }) => ({ column: stage })),
    async status(at, one, sender) {
      const { status } = one
      if (status === 'wontfix') return setStatus(at, one, sender)
      const answer = await move({ ...at, status }, sender)
      // `wontfix` nimmt nur der Mensch zurück: Dafür hat er seine eigene Operation.
      return 'reason' in answer && answer.reason === 'ticket-closed' ? setStatus(at, one, sender) : answer
    },
    criterion: to(change.boardCheckCriterion, ({ index, label, checked }) => ({ index, label, checked })),
    removeCriterion: to(change.boardRemoveCriterion, ({ index, label }) => ({ index, label })),
    criterionPlan: to(change.boardPlanCriterion, ({ index, label, plan }) => ({ index, label, plan })),
    addCriterion: to(change.boardAddCriterion, ({ label, plan }) => ({ label, plan })),
    resolve: to(change.boardResolveTicket, none),
    reopen: to(change.boardReopenTicket, none),
    archive: to(change.boardArchiveTicket, none),
    restore: to(change.boardRestoreTicket, none),
    addReference: to(change.boardAddReference, ({ path }) => ({ path })),
    removeReference: to(change.boardRemoveReference, ({ path }) => ({ path })),
    linkSession: to(change.boardLinkSession, ({ sessionId, stage, linked }) => ({
      ...{ session: sessionId, column: stage, linked }
    })),
    unlinkSession: to(change.boardUnlinkSession, ({ sessionIds }) => ({ sessions: sessionIds }))
  }
}

/** Warum nichts angelegt wurde, in der Form des Fensters. */
function notCreated(reason: string, detail: RefusalDetail | undefined): CreateResult {
  if (detail?.file) {
    const { reason: why, entry, left = [] } = detail.file
    return { kind: 'failed', ...fileProblem(why, entry), created: left }
  }
  if (reason === 'feature-sunset') return { kind: 'invalid', reason: 'sunset' }
  if (reason === 'image-invalid') return { kind: 'invalid', reason: 'image' }
  return { kind: 'invalid', reason: reason === 'write-failed' ? 'name' : 'root' }
}

/** So oft und mit diesem Abstand liest das Fenster ein Ticket nach, das gerade nicht lesbar ist. */
const READ_ATTEMPTS = 5
const READ_PAUSE_MS = 100

/**
 * Das Ticket, wie die Karte des Fensters es jetzt zeigt; `undefined`, wenn es fort ist. Ist die Datei nur gerade nicht
 * lesbar (ein Virenscanner unter Windows), fragt es ein paar Mal nach: Sonst hieße eine gespeicherte Änderung nicht
 * gespeichert.
 */
export function ticketInWindow(operations: AgentOperationParts) {
  const boardNow = windowSnapshot(operations, boardWatch)
  return async (path: string, sender: WindowConnection): Promise<Ticket | undefined> => {
    const feature = ticketLocation(path)?.feature
    if (feature === undefined) return undefined
    for (let attempt = 1; ; attempt++) {
      const board = await boardNow({ feature }, sender)
      const ticket = board?.tickets.find((one) => one.path === path)
      const passing = board?.unreadable.some((one) => one === path)
      if (ticket || !passing || attempt === READ_ATTEMPTS) return ticket
      await new Promise((done) => setTimeout(done, READ_PAUSE_MS))
    }
  }
}

export function boardChangeRoutes(operations: AgentOperationParts) {
  const changes = changesOf(operations)
  const create = askExplained(operations, boardCreateTicket)
  const ticketNow = ticketInWindow(operations)
  return {
    async update({ path, hash, change: one }: Update, sender: WindowConnection): Promise<TicketWriteResult> {
      const ask = changes[one.kind] as (at: At, change: BoardTicketChange, from: WindowConnection) => Promise<Asked>
      const answer = await ask({ ticket: path, revision: hash }, one, sender)
      if ('value' in answer) {
        const ticket = await ticketNow(path, sender)
        return ticket ? { kind: 'saved', ticket } : { kind: 'changed' }
      }
      const { reason, detail } = answer
      if (reason === 'revision-changed') return { kind: 'changed', ticket: await ticketNow(path, sender) }
      if (reason === 'not-found') return { kind: 'failed', ...fileProblem('missing', path) }
      const refused = REFUSALS[reason]
      if (!refused) return { kind: 'failed', ...(detail?.file ?? fileProblem('failed', path)) }
      // Ein geschlossenes Ticket nimmt keine Spalte; beim Ziehen heißt beides gleich.
      return { kind: 'refused', reason: one.kind === 'stage' && refused === 'closed' ? 'column' : refused }
    },
    async createTicket({ images, ...input }: NewTicket, sender: WindowConnection): Promise<CreateResult> {
      const pictures = images?.map(({ type, data }) => ({
        type,
        data: Buffer.from(data.buffer, data.byteOffset, data.byteLength).toString('base64')
      }))
      const answer = await create({ ...input, images: pictures }, sender)
      return 'value' in answer
        ? { kind: 'created', path: answer.value.ticket }
        : notCreated(answer.reason, answer.detail)
    }
  }
}
