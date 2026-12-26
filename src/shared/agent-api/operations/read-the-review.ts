/**
 * Anwendungsfall „Die Prüfung eines Tickets lesen“ (workflow-board/79): Belege, Rückgaben, Prüfablauf, Prüfnotizen,
 * Auftrag und der Stand der unabhängigen Prüfung. Jede Operation läuft ohne Fenster und nennt nur, was zu einem Ticket
 * im Ordner des Aufrufers gehört. Rein.
 */
import * as v from 'valibot'
import { filledPath } from '../../contract/values'
import { text } from '../../contract/workflow-values'
import { assignment } from '../../workflow/assignment'
import { extraChoices, extraScope } from '../../workflow/extra-changes'
import { independentState } from '../../workflow/independent-review'
import { MAX_TICKET_IMAGE_BYTES } from '../../workflow/model'
import { evidenceState, evidenceTicket } from '../../workflow/point-evidence'
import { returnSnapshot } from '../../workflow/return-history'
import { reviewNotes } from '../../workflow/review-notes'
import { runbookState } from '../../workflow/runbook'
import { defineOperation } from '../define-operation'

const read = { useCase: 'read-the-review', access: 'see', effect: 'read', needsApp: true } as const
const ticket = filledPath
const uuid = v.pipe(v.string(), v.uuid())
const EXAMPLE = '.scratch/checkout/issues/04-pay-by-invoice.md'

export const boardPointEvidence = defineOperation({
  ...read,
  id: 'board.point-evidence',
  input: v.strictObject({ ticket: evidenceTicket }),
  output: evidenceState,
  reasons: { invalid: 'other', failed: 'other' },
  description:
    'The evidence a human or an agent left at the points of a review: text and files, each with the point it belongs ' +
    'to. "ticket" is the path of the ticket from board.show. Read a file with board.point-asset. invalid: not a ' +
    'ticket of this board. failed: the evidence could not be read.',
  example: { ticket: EXAMPLE }
})

export const boardPointAsset = defineOperation({
  ...read,
  id: 'board.point-asset',
  input: v.strictObject({ ticket: evidenceTicket, id: uuid }),
  output: v.strictObject({
    /** `application/octet-stream`, wenn die Datei keins der Bildformate der Tickets ist. */
    mimeType: v.string(),
    size: v.pipe(v.number(), v.safeInteger(), v.minValue(1), v.maxValue(MAX_TICKET_IMAGE_BYTES)),
    /** Die Bytes in base64: Ein Beleg ist eine beliebige Datei, darum kein Inhalt `image` wie bei `board.ticket-image`. */
    data: v.pipe(v.string(), v.base64())
  }),
  reasons: { missing: 'absent', changed: 'conflict', invalid: 'other', failed: 'other' },
  description:
    'One file of the evidence, with its media type and its bytes in base64. "id" is the id of the file from ' +
    'board.point-evidence. missing: no such file. changed: the file is gone or no longer the one that was added. ' +
    'invalid: not a ticket of this board, or not a plain file next to it. failed: it could not be read. ' +
    'reply-too-large: read the file at "src" instead.',
  example: { ticket: EXAMPLE, id: '4b1d5f0e-3c1a-4d52-9d3e-0a6f2f6f9f10' }
})

export const boardExtraChoices = defineOperation({
  ...read,
  id: 'board.extra-choices',
  input: v.strictObject(extraScope.entries),
  output: v.strictObject({ choices: extraChoices }),
  reasons: { unavailable: 'other' },
  description:
    'What the reviewer decided about changes outside of the assignment of a ticket, per file: accept or object. ' +
    'It holds for one state only: "worktree" and its "head" commit, and "assignment", the hash of the original ' +
    'assignment from board.assignment. unavailable: the decisions could not be read.',
  example: { ticket: EXAMPLE, worktree: '/projects/shop', head: 'c0ffee', assignment: 'a1b2c3' }
})

export const boardReturnHistory = defineOperation({
  ...read,
  id: 'board.return-history',
  input: v.strictObject({ ticket }),
  output: v.strictObject({ entries: v.array(returnSnapshot) }),
  reasons: { unavailable: 'other' },
  description:
    'Every time a review gave the ticket back, oldest first: the reason, the notes, and what the reviewer saw then ' +
    '(assignment, code, chat, checks, evidence, independent review). "missing" names what could not be recorded. ' +
    'unavailable: the history could not be read.',
  example: { ticket: EXAMPLE }
})

export const boardRecheckFiles = defineOperation({
  ...read,
  id: 'board.recheck-files',
  input: v.strictObject({ ticket, id: uuid, head: text(64) }),
  output: v.strictObject({ files: v.nullable(v.array(v.string())) }),
  reasons: {},
  description:
    'The files that changed since the ticket was last given back. "id" is the last entry of board.return-history, ' +
    '"head" the commit its worktree is on now. "files" is null if the two states cannot be compared: another ' +
    'entry is the last one, the worktree is gone or moved on, or the history was rewritten.',
  example: { ticket: EXAMPLE, id: '4b1d5f0e-3c1a-4d52-9d3e-0a6f2f6f9f10', head: 'c0ffee' }
})

export const boardIndependentReview = defineOperation({
  ...read,
  id: 'board.independent-review',
  input: v.strictObject({ ticket }),
  output: independentState,
  reasons: {},
  description:
    'Where the independent review of a ticket stands and what it reported. "enabled" says whether Minimap runs one in ' +
    'this environment. "state": idle, running, complete, incomplete (something was not checked), stale (the code ' +
    'changed since), unsupported (this version of the CLI cannot do it) or unavailable.',
  example: { ticket: EXAMPLE }
})

export const boardRunbook = defineOperation({
  ...read,
  id: 'board.runbook',
  input: v.strictObject({ ticket }),
  output: v.strictObject(runbookState),
  reasons: { invalid: 'other', unavailable: 'other' },
  description:
    'The runbook of a ticket: the steps to try it out, each with its type and state. No steps: it has none. ' +
    '"version" names this state of the file. invalid: the file is not a runbook. unavailable: no such ticket, or not ' +
    'readable.',
  example: { ticket: EXAMPLE }
})

export const boardReviewNotes = defineOperation({
  ...read,
  id: 'board.review-notes',
  input: v.strictObject({ ticket }),
  output: reviewNotes,
  reasons: { invalid: 'other', unavailable: 'other' },
  description:
    'The notes and objections of a review with their place, version and status, and their history ("journal"). ' +
    'invalid: not the path of a ticket. unavailable: the notes could not be read.',
  example: { ticket: EXAMPLE }
})

export const boardReviewDesign = defineOperation({
  ...read,
  id: 'board.review-design',
  input: v.strictObject({ ticket }),
  output: v.strictObject({ design: v.nullable(v.strictObject({ path: filledPath, hash: v.string() })) }),
  reasons: {},
  description:
    'The HTML design the ticket is reviewed against, with the hash of its content. "design" is null unless the ' +
    'original assignment names exactly one and the file is still the same.',
  example: { ticket: EXAMPLE }
})

export const boardAssignment = defineOperation({
  ...read,
  id: 'board.assignment',
  input: v.strictObject({ ticket }),
  output: v.strictObject({ original: v.nullable(assignment), current: v.nullable(assignment) }),
  reasons: {},
  description:
    'What the ticket asked for when work on it began ("original") and what it asks for now ("current"): title, ' +
    'criteria, sections and the text of the sources it names. null: nothing was recorded, or there is no such ticket.',
  example: { ticket: EXAMPLE }
})
