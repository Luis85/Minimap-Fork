/**
 * Anwendungsfall „Ein Ticket ändern“ (workflow-board/72): Kriterien und Prüfpläne, schließen, wieder öffnen, archivieren,
 * Referenzen und Sessions, je Art der Änderung eine Operation (E116). Jede nimmt den gelesenen Stand (`revision`) und
 * schreibt denselben Weg wie das Fenster. Spalte und Status setzt `board.move-ticket`; nur `wontfix` setzt und nimmt der
 * Mensch allein zurück, mit `board.set-status`. Schließen darf jeder mit `control` (E159).
 *
 * Keine davon trägt `destructive`: Sie ändern Zeilen einer Datei, keine löscht eine. Rein.
 */
import * as v from 'valibot'
import { filledPath, sessionId } from '../../contract/values'
import { columnId } from '../../contract/workflow-values'
import { checkPlan } from '../../workflow/check-plan'
import { manualStatuses } from '../../workflow/model'
import {
  criterionIndex,
  criterionLabel,
  criterionToAdd,
  MAX_UNLINKED_SESSIONS
} from '../../workflow/ticket-change-fields'
import { COMMON_REASONS, defineOperation } from '../define-operation'
import { BOARD_REASONS, changedTicket, MAY_START_RUNS, ticketAt } from './work-with-the-board'

const change = {
  useCase: 'change-a-ticket',
  access: 'control',
  effect: 'write',
  needsApp: true,
  output: changedTicket
} as const

/** Was jede Änderung ablehnen kann. */
const REASONS = { ...COMMON_REASONS, 'write-failed': BOARD_REASONS['write-failed'] } as const

/** Was für jede gilt; steht am Ende jeder Beschreibung. */
const COMMON =
  ' "ticket" is its path and "revision" its revision, both from board.show; the reply has the new revision. If ' +
  '"worktreesKnown" in the reply is false, Git could not list the worktrees and the change went to the main folder. ' +
  'not-found: no such ticket. revision-changed: someone changed the file; read the board again and decide anew. ' +
  'write-failed: the file could not be written and is as it was; "file" in "detail" says why.'

const at = { ticket: '.scratch/checkout/issues/04-pay-by-invoice.md', revision: '9f86d081884c7d65' }
const CRITERION = 'Shows the invoice'

/** Welches Kriterium: `label` entscheidet, die Stelle zählt nur bei zweien mit demselben Namen. */
const criterion = { ...ticketAt, index: criterionIndex, label: criterionLabel }
const CRITERION_REASONS = { ...REASONS, 'criterion-not-found': 'absent' } as const
const WHICH_CRITERION =
  ' "label" is its text as in the file and "index" its position from 0; if it moved, the one with this label counts. ' +
  'board.watch and board.assignment list them. criterion-not-found: no criterion with this label.'

export const boardCheckCriterion = defineOperation({
  ...change,
  id: 'board.check-criterion',
  input: v.strictObject({ ...criterion, checked: v.boolean() }),
  reasons: CRITERION_REASONS,
  description: `Ticks or unticks an acceptance criterion of a ticket.${WHICH_CRITERION}${COMMON}`,
  example: { ...at, index: 0, label: CRITERION, checked: true }
})

export const boardRemoveCriterion = defineOperation({
  ...change,
  id: 'board.remove-criterion',
  input: v.strictObject(criterion),
  reasons: CRITERION_REASONS,
  description: `Removes an acceptance criterion of a ticket with its check plan.${WHICH_CRITERION}${COMMON}`,
  example: { ...at, index: 0, label: CRITERION }
})

export const boardPlanCriterion = defineOperation({
  ...change,
  id: 'board.plan-criterion',
  input: v.strictObject({ ...criterion, plan: v.nullable(checkPlan) }),
  reasons: CRITERION_REASONS,
  description:
    'Sets how an acceptance criterion of a ticket is checked, or removes that with "plan": null. "kind" is standard, ' +
    'review or critical, "expectation" one line about what to see, "reference" the way: manual, studio or a workflow ' +
    `with its version.${WHICH_CRITERION}${COMMON}`,
  example: {
    ...at,
    ...{ index: 0, label: CRITERION },
    plan: { kind: 'standard', expectation: 'The invoice is there', reference: { kind: 'manual' } }
  }
})

export const boardAddCriterion = defineOperation({
  ...change,
  id: 'board.add-criterion',
  input: v.strictObject({ ...ticketAt, label: criterionToAdd, plan: v.optional(checkPlan) }),
  reasons: REASONS,
  description: `Adds an unticked acceptance criterion to a ticket, with "plan" also how to check it.${COMMON}`,
  example: { ...at, label: CRITERION }
})

export const boardResolveTicket = defineOperation({
  ...change,
  id: 'board.resolve-ticket',
  input: v.strictObject(ticketAt),
  reasons: {
    ...REASONS,
    'blockers-open': 'other',
    'criteria-open': 'other',
    'ticket-closed': BOARD_REASONS['ticket-closed']
  },
  description:
    'Closes a ticket (status resolved). Some projects leave that to the human; follow their rules. ' +
    'criteria-open: a criterion is not ticked, or there is none. blockers-open: a ticket it depends on is not closed. ' +
    `ticket-closed: closed or archived already, or the human declined it (wontfix).${MAY_START_RUNS}${COMMON}`,
  example: at
})

export const boardReopenTicket = defineOperation({
  ...change,
  id: 'board.reopen-ticket',
  input: v.strictObject(ticketAt),
  reasons: REASONS,
  description:
    'Opens a closed ticket again, with the status it had before, else needs-triage. A ticket that is not closed stays ' +
    `as it is.${MAY_START_RUNS}${COMMON}`,
  example: at
})

export const boardArchiveTicket = defineOperation({
  ...change,
  id: 'board.archive-ticket',
  input: v.strictObject(ticketAt),
  reasons: REASONS,
  description: `Archives a ticket: It leaves the columns, its file stays. Undo it with board.restore-ticket.${COMMON}`,
  example: at
})

export const boardRestoreTicket = defineOperation({
  ...change,
  id: 'board.restore-ticket',
  input: v.strictObject(ticketAt),
  reasons: REASONS,
  description:
    'Brings an archived ticket back with the status it had before. A ticket that is not archived stays as it is.' +
    `${MAY_START_RUNS}${COMMON}`,
  example: at
})

export const boardAddReference = defineOperation({
  ...change,
  id: 'board.add-reference',
  input: v.strictObject({ ...ticketAt, path: filledPath }),
  reasons: { ...REASONS, unsupported: 'other', 'too-many-references': 'other' },
  description:
    'Adds a file or folder to the references of a ticket. "path" is relative to the environment and need not exist. ' +
    'outside-scope: it leads out of the environment. unsupported: a name that Windows does not allow. ' +
    `too-many-references: the ticket has 200 already.${COMMON}`,
  example: { ...at, path: 'docs/invoice.md' }
})

export const boardRemoveReference = defineOperation({
  ...change,
  id: 'board.remove-reference',
  input: v.strictObject({ ...ticketAt, path: filledPath }),
  reasons: REASONS,
  description:
    'Removes a file or folder from the references of a ticket; the file itself stays. Without this reference the ' +
    `ticket stays as it is.${COMMON}`,
  example: { ...at, path: 'docs/invoice.md' }
})

export const boardLinkSession = defineOperation({
  ...change,
  id: 'board.link-session',
  input: v.strictObject({
    ...ticketAt,
    session: sessionId,
    column: v.optional(columnId),
    linked: v.optional(v.literal(true))
  }),
  reasons: REASONS,
  description:
    'Links an agent session (its id) to a ticket. With "column" the ticket also moves there if it may; the reply says ' +
    'where it is. The session then works on the ticket: the Autopilot leaves it alone and the ticket shows that the ' +
    'chat needs the human. "linked": true only links it, unless it already works on the ticket. The session is ' +
    `neither started nor checked.${MAY_START_RUNS}${COMMON}`,
  example: { ...at, session: '4b1d5f0e-3c1a-4d52-9d3e-0a6f2f6f9f10' }
})

export const boardUnlinkSession = defineOperation({
  ...change,
  id: 'board.unlink-session',
  input: v.strictObject({
    ...ticketAt,
    /** Alle IDs einer Session, die heutige und frühere (sessions/55). */
    sessions: v.pipe(v.array(sessionId), v.minLength(1), v.maxLength(MAX_UNLINKED_SESSIONS))
  }),
  reasons: REASONS,
  description:
    'Unlinks sessions (their ids) from a ticket; its column and the sessions stay. An id that is not linked changes ' +
    `nothing.${COMMON}`,
  example: { ...at, sessions: ['4b1d5f0e-3c1a-4d52-9d3e-0a6f2f6f9f10'] }
})

export const boardSetStatus = defineOperation({
  ...change,
  id: 'board.set-status',
  callers: 'human',
  input: v.strictObject({ ...ticketAt, status: v.picklist(manualStatuses) }),
  reasons: {
    ...REASONS,
    'ticket-closed': BOARD_REASONS['ticket-closed'],
    'feature-sunset': BOARD_REASONS['feature-sunset']
  },
  description:
    'For the human only, in the Minimap window: sets the status of a ticket, also wontfix, and takes a ticket out of ' +
    'wontfix. Everyone else uses board.move-ticket. ticket-closed: closed or archived. feature-sunset: tickets of this ' +
    `feature keep their status.${COMMON}`,
  example: { ...at, status: 'wontfix' }
})
