/**
 * Anwendungsfall „Zur Prüfung eines Tickets schreiben“ (workflow-board/82): Belege, Prüfablauf, Prüfnotizen, Auftrag,
 * Entscheidungen zu Änderungen außerhalb des Auftrags, ein Bug aus der Prüfung und die Rücknahme einer schnellen Abnahme.
 * Alle laufen ohne Fenster. Keine nimmt ein Ticket ab oder gibt es zurück (E124).
 *
 * Prüfnotizen haben je Art der Änderung eine Operation (E116). Ein Agent beginnt sie und meldet sie als behoben; alles
 * andere daran tut nur der Mensch. Wer schreibt, sagt der Aufrufer, nie eine Eingabe. Rein.
 */
import * as v from 'valibot'
import { filledPath } from '../../contract/values'
import { text } from '../../contract/workflow-values'
import { extraChoice, extraScope } from '../../workflow/extra-changes'
import { MAX_TICKET_IMAGE_BYTES } from '../../workflow/model'
import { assetName, evidencePoint, evidenceText, evidenceTicket } from '../../workflow/point-evidence'
import { bugRequest } from '../../workflow/review-bug'
import { noteFields, noteSelection, noteTarget } from '../../workflow/review-notes'
import { runbookState } from '../../workflow/runbook'
import { COMMON_REASONS, defineOperation } from '../define-operation'
import { BOARD_REASONS } from './work-with-the-board'

const write = { useCase: 'write-the-review', access: 'control', effect: 'write', needsApp: true } as const
const ticket = filledPath
const uuid = v.pipe(v.string(), v.uuid())
const EXAMPLE = '.scratch/checkout/issues/04-pay-by-invoice.md'
const ID = '4b1d5f0e-3c1a-4d52-9d3e-0a6f2f6f9f10'
const CHANGED = { 'revision-changed': COMMON_REASONS['revision-changed'] } as const
const WRITE_FAILED = { 'write-failed': BOARD_REASONS['write-failed'] } as const

export const boardUndoQuickAcceptance = defineOperation({
  ...write,
  id: 'board.undo-quick-acceptance',
  idempotent: false,
  input: v.strictObject({ token: uuid }),
  output: v.strictObject({ ticket: v.string(), status: v.string(), revision: v.string() }),
  reasons: { expired: 'other', ...CHANGED, ...WRITE_FAILED },
  description:
    'Takes back a quick acceptance: the ticket gets the text it had before. "token" is the one the acceptance gave; ' +
    'it is valid for 15 seconds, once and in this environment only. expired: too late, used already or unknown. ' +
    'revision-changed: someone changed the ticket since, it stays as it is. write-failed: the file could not be written.',
  example: { token: ID }
})

const { path: _path, hash: _hash, ...bugFields } = bugRequest.entries

export const boardReportBug = defineOperation({
  ...write,
  id: 'board.report-bug',
  input: v.strictObject({ ...bugFields, ticket: bugRequest.entries.path, ticketRevision: bugRequest.entries.hash }),
  output: v.strictObject({ ticket: v.string() }),
  reasons: { ...CHANGED, invalid: 'other', 'evidence-unreadable': 'other', ...WRITE_FAILED },
  description:
    'Creates a bug ticket from a point of a review, in the same feature, with the evidence of that point and a link ' +
    'back. "ticket" and "ticketRevision" are its path and revision from board.show; "pointId", "revision", "anchorKey" ' +
    'and "pointTitle" name the point as in board.point-evidence. "requestId" is a UUID you make up once per bug: the ' +
    'same one again returns the ticket that exists. revision-changed: the ticket changed. invalid: not a ticket of ' +
    'this board. evidence-unreadable: a file of the evidence is gone or changed. write-failed: it could not be ' +
    'created, for example because the feature is sunset.',
  example: {
    ...{ ticket: EXAMPLE, ticketRevision: '9f86d081884c7d65', requestId: ID },
    ...{ pointId: 'criterion:0', pointTitle: 'Shows the invoice', revision: 'c0ffee', anchorKey: 'Shows the invoice' },
    ...{ title: 'Invoice is empty', actual: 'The page is blank', expected: 'The invoice', steps: '' }
  }
})

const point = { ticket: evidenceTicket, ...evidencePoint }
const examplePoint = {
  ...{ ticket: EXAMPLE, pointId: 'criterion:0', revision: 'c0ffee', anchorKey: 'Shows the invoice' },
  target: 'point' as const
}
const POINT =
  ' "pointId", "revision", "anchorKey" and "target" name the point as in board.point-evidence. invalid: not a ticket of ' +
  'this board, or its folder cannot be used.'

export const boardWritePointText = defineOperation({
  ...write,
  id: 'board.write-point-text',
  input: v.strictObject({ ...point, text: evidenceText }),
  output: v.strictObject({}),
  reasons: { invalid: 'other', ...WRITE_FAILED },
  description:
    'Sets the text of the evidence at one point of a review; an empty "text" removes it. The text that was there is ' +
    `replaced, so read board.point-evidence first.${POINT} write-failed: it could not be saved.`,
  example: { ...examplePoint, text: 'The invoice opens' }
})

export const boardAddPointAsset = defineOperation({
  ...write,
  id: 'board.add-point-asset',
  idempotent: false,
  input: v.strictObject({
    ...point,
    name: assetName,
    /** Die Bytes in base64: Eine Eingabe ist JSON. */
    data: v.pipe(v.string(), v.nonEmpty(), v.maxLength(Math.ceil(MAX_TICKET_IMAGE_BYTES / 3) * 4), v.base64())
  }),
  output: v.strictObject({ id: v.string(), src: v.string() }),
  reasons: { invalid: 'other', 'too-many-images': 'other', ...WRITE_FAILED },
  description:
    'Adds a file to the evidence at one point of a review, such as a screenshot or a log. "data" is its content in ' +
    `base64. The file goes to assets/ next to the ticket; the reply has its "id" and "src".${POINT} Also invalid: the ` +
    'name of an image, but the content is none, or the file is over 10 MB. Outside of the window much less fits: about 90 KB ' +
    'on a command line, about 5 MB through an MCP server. too-many-images: this point has 5 images ' +
    'already. write-failed: it could not be saved; nothing is left behind.',
  example: { ...examplePoint, name: 'log.txt', data: 'T0s=' }
})

export const boardRemovePointAsset = defineOperation({
  ...write,
  id: 'board.remove-point-asset',
  input: v.strictObject({ ...point, id: uuid }),
  output: v.strictObject({}),
  reasons: { invalid: 'other', ...WRITE_FAILED },
  description:
    'Removes a file from the evidence at one point of a review; the file itself stays in assets/. "id" is its id from ' +
    `board.point-evidence; an unknown one changes nothing.${POINT} write-failed: it could not be saved.`,
  example: { ...examplePoint, id: ID }
})

/** Nur der Mensch (E318): Sonst nähme ein Agent seine eigene Änderung an, und darauf verlässt sich die schnelle Abnahme. */
export const boardChooseExtra = defineOperation({
  ...write,
  id: 'board.choose-extra',
  callers: 'human',
  input: v.strictObject({ ...extraScope.entries, ...extraChoice.entries }),
  output: v.strictObject({}),
  reasons: { invalid: 'other', ...WRITE_FAILED },
  description:
    'Saves the decision about a changed file outside of the assignment of a ticket: accept, object, or clear to take ' +
    'the decision back. It holds for one state: "worktree" and its "head" commit, ' +
    '"assignment", the hash of the original assignment from board.assignment, and "stamp", the hash of the patch. ' +
    'invalid: not a ticket of this board. write-failed: it could not be saved.',
  example: {
    ...{ ticket: EXAMPLE, worktree: '/projects/shop', head: 'c0ffee', assignment: 'a1b2c3', path: 'package.json' },
    ...{ source: 'committed', stamp: 'c'.repeat(64), decision: 'object' }
  }
})

export const boardSaveRunbook = defineOperation({
  ...write,
  id: 'board.save-runbook',
  input: v.strictObject({ ticket, version: runbookState.version, steps: runbookState.steps }),
  output: v.strictObject({ version: v.string() }),
  reasons: { ...CHANGED, invalid: 'other', unavailable: 'other', ...WRITE_FAILED },
  description:
    'Saves the runbook of a ticket, the steps to try it out. Send all steps and the "version" you read with ' +
    'board.runbook, also for the first one; the reply has the new version. "type" is pullRequest, command, deployment ' +
    'or manual, "status" open, running, blocked or done; a new step gets a UUID you make up as "id". Saving never runs a ' +
    'step. revision-changed: someone changed the runbook; read it again. invalid: the file is not a runbook, or the new ' +
    'one is too large. unavailable: no such ticket, or not readable. write-failed: it could not be saved.',
  example: {
    ...{ ticket: EXAMPLE, version: '9f86d081884c7d65' },
    steps: [
      {
        ...{ id: ID, type: 'command', name: 'Start the shop', reference: '', environment: '' },
        ...{ command: 'npm run dev', details: '', status: 'open' }
      }
    ]
  }
})

export const boardBeginAssignment = defineOperation({
  ...write,
  id: 'board.begin-assignment',
  input: v.strictObject({ ticket, revision: text(128) }),
  output: v.strictObject({ recorded: v.boolean(), because: v.optional(v.picklist(['not-needed', 'work-began'])) }),
  reasons: { ...COMMON_REASONS, ...WRITE_FAILED },
  description:
    'Records what a ticket asks for now, before work on it begins, so that the review can compare it later ' +
    '(board.assignment). "revision" is its revision from board.show. The first record stays. "recorded" is false if ' +
    'nothing was recorded, and "because" says why: not-needed (the ticket is not ready to be built) or work-began. Once a worktree of the ticket, ' +
    'of its feature or of nobody has changes, only the human, in the Minimap window, can still record it. not-found: no such ticket. ' +
    'revision-changed: someone changed it; read the board again. write-failed: it could not be saved, or Git could not ' +
    'say whether work has begun.',
  example: { ticket: EXAMPLE, revision: '9f86d081884c7d65' }
})

/** Die Notizen, die sich änderten, nie alle: Die ganze Liste passte vielleicht nicht in die Antwort. */
const notes = {
  output: v.strictObject({
    notes: v.array(v.strictObject({ id: v.string(), version: v.number(), kind: v.string(), status: v.string() }))
  }),
  reasons: { ...CHANGED, invalid: 'other', unavailable: 'other' }
} as const
const forTheHuman = { ...write, ...notes, callers: 'human' } as const
const one = { ticket, ...noteTarget }
const several = v.strictObject({ ticket, targets: noteSelection })
const exampleOne = { ticket: EXAMPLE, id: ID, version: 1 }
const exampleSeveral = { ticket: EXAMPLE, targets: [{ id: ID, version: 1 }] }
const NOTES =
  ' "id" and "version" come from board.review-notes; the reply has the new versions. revision-changed: a note has another ' +
  'version or is gone, nothing was changed. invalid: not possible in the status the note has, or not the path of a ' +
  'ticket. unavailable: the notes could not be read or saved.'
const HUMAN = 'For the human only, in the Minimap window: '

export const boardBeginReviewNotes = defineOperation({
  ...write,
  ...notes,
  id: 'board.begin-review-notes',
  input: several,
  description: `Says that you started to work on notes of a review that were handed over (status handedOff).${NOTES}`,
  example: exampleSeveral
})

export const boardCorrectReviewNotes = defineOperation({
  ...write,
  ...notes,
  id: 'board.correct-review-notes',
  input: several,
  description:
    'Says that you fixed what notes of a review ask for (status handedOff or inProgress); they become ready, and the ' +
    `human confirms them.${NOTES}`,
  example: exampleSeveral
})

export const boardAddReviewNote = defineOperation({
  ...forTheHuman,
  id: 'board.add-review-note',
  input: v.strictObject({ ticket, id: v.optional(noteTarget.id), note: v.strictObject(noteFields) }),
  reasons: { invalid: 'other', unavailable: 'other' },
  description:
    `${HUMAN}adds a note, an objection or a draft to the review of a ticket. "id" is a UUID made up once per note: the ` +
    'same one again adds nothing. invalid: not the path of a ticket. ' +
    'unavailable: the notes could not be read or saved.',
  example: {
    ticket: EXAMPLE,
    note: { kind: 'note', revision: 'c0ffee', anchor: { kind: 'ticket' }, text: 'Check the total' }
  }
})

export const boardEditReviewNote = defineOperation({
  ...forTheHuman,
  id: 'board.edit-review-note',
  input: v.strictObject({ ...one, text: noteFields.text }),
  description: `${HUMAN}changes the text of a note of a review; it is open again.${NOTES}`,
  example: { ...exampleOne, text: 'Check the total and the tax' }
})

export const boardPublishReviewNote = defineOperation({
  ...forTheHuman,
  id: 'board.publish-review-note',
  input: v.strictObject({ ...one, as: v.picklist(['note', 'objection']) }),
  description: `${HUMAN}turns a draft into a note or an objection.${NOTES}`,
  example: { ...exampleOne, as: 'note' }
})

export const boardWithdrawObjection = defineOperation({
  ...forTheHuman,
  id: 'board.withdraw-objection',
  input: v.strictObject(one),
  description: `${HUMAN}turns an objection of a review into a plain note.${NOTES}`,
  example: exampleOne
})

export const boardRemoveReviewNote = defineOperation({
  ...forTheHuman,
  id: 'board.remove-review-note',
  destructive: true,
  input: v.strictObject(one),
  description:
    `${HUMAN}removes a note from the review of a ticket. A published one stays in the history, a draft is gone for ` +
    `good.${NOTES}`,
  example: exampleOne
})

export const boardHandOffReviewNotes = defineOperation({
  ...forTheHuman,
  id: 'board.hand-off-review-notes',
  input: several,
  description: `${HUMAN}hands notes of a review over to an agent session; drafts become notes.${NOTES}`,
  example: exampleSeveral
})

export const boardConfirmReviewNotes = defineOperation({
  ...forTheHuman,
  id: 'board.confirm-review-notes',
  input: several,
  description: `${HUMAN}confirms that notes of a review are dealt with (status ready).${NOTES}`,
  example: exampleSeveral
})

export const boardReopenConfirmedNotes = defineOperation({
  ...forTheHuman,
  id: 'board.reopen-confirmed-notes',
  input: several,
  description: `${HUMAN}takes the last confirmation back, for exactly the notes it was about.${NOTES}`,
  example: exampleSeveral
})
