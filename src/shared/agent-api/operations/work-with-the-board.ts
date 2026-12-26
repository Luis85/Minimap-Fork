/**
 * Anwendungsfall „Mit dem Board arbeiten“ (workflow-board/67): `board.show` liest Spalten, Features und Tickets der
 * Umgebung, `board.create-ticket` legt ein Ticket an, `board.move-ticket` setzt Spalte oder Status. Sie laufen ohne
 * Fenster und gehen über denselben Dienst wie das Board im Fenster (`src/main/ports/board-tickets.ts`).
 *
 * Keine davon schließt, archiviert oder stellt ein (schließen und archivieren: `change-a-ticket.ts`), und keine ändert die Marken `autopilot` und `fastlane` eines
 * Features (E258). Ein Wechsel kann trotzdem einen Lauf starten, wenn der Mensch einen Autopiloten oder Auslöser
 * eingeschaltet hat; das sagen die Beschreibungen. Rein.
 */
import * as v from 'valibot'
import { manualStatuses, MAX_TICKET_IMAGE_BYTES, MAX_TICKET_IMAGES, ticketImageTypes } from '../../workflow/model'
import { newTicketBug, newTicketFields } from '../../workflow/new-ticket'
import { COMMON_REASONS, defineOperation } from '../define-operation'

/** Die eigenen Gründe des Anwendungsfalls und des Änderns eines Tickets. */
export const BOARD_REASONS = {
  'not-found': COMMON_REASONS['not-found'],
  /** Der Ordner der Tickets fehlt oder lässt sich nicht lesen. */
  'board-unavailable': 'absent',
  /** Die Spalte gibt es nicht, oder es ist die geschlossene. */
  'column-refused': 'other',
  /** Ein ungeklärtes Ticket verschiebt nur ein neuer Status. */
  'in-triage': 'other',
  /** Geschlossen, archiviert oder, beim Status, abgelehnt (`wontfix`). */
  'ticket-closed': 'other',
  'feature-sunset': 'other',
  /** Bilder ohne Bug, oder eins ist nicht das, was sein Typ sagt. */
  'image-invalid': 'other',
  'write-failed': 'other'
} as const

const useCase = 'work-with-the-board'
/** Ein Pfad oder eine Kennung aus der Hand des Aufrufers. */
const named = v.pipe(v.string(), v.nonEmpty(), v.maxLength(1_024))
/** Wie `hash` in `workflow.update`. */
const revision = v.pipe(v.string(), v.nonEmpty(), v.maxLength(128))
/** Welches Ticket in welchem Stand; jede Änderung nennt beides. */
export const ticketAt = { ticket: named, revision }
/** Ein Bild für einen Bug: Eine Eingabe ist JSON, darum die Bytes in base64. */
const image = v.strictObject({
  type: v.picklist(ticketImageTypes),
  data: v.pipe(v.string(), v.nonEmpty(), v.maxLength(Math.ceil(MAX_TICKET_IMAGE_BYTES / 3) * 4), v.base64())
})
/** Der Status, den ein Aufrufer setzen darf; `wontfix` entscheidet der Mensch. */
const status = v.picklist(manualStatuses.filter((one) => one !== 'wontfix'))

/** Ein Feld für alle drei: Nennt Git die Worktrees nicht, gibt es für das Board nur den Hauptordner. */
const worktreesKnown = v.boolean()

/** Das Ticket nach einer Änderung. Nie sein Text: Der passte vielleicht nicht in die Antwort, geschrieben wäre trotzdem. */
export const changedTicket = v.strictObject({
  ticket: v.string(),
  status: v.string(),
  column: v.string(),
  revision: v.string(),
  worktreesKnown
})

export const MAY_START_RUNS =
  ' If the human has switched on an autopilot or a trigger for the board, this can start an agent run.'

export const boardShow = defineOperation({
  id: 'board.show',
  useCase,
  access: 'see',
  effect: 'read',
  needsApp: true,
  input: v.strictObject({ feature: v.optional(newTicketFields.feature) }),
  output: v.strictObject({
    columns: v.array(v.strictObject({ id: v.string(), title: v.string() })),
    features: v.array(
      v.strictObject({
        id: v.string(),
        title: v.string(),
        sunset: v.boolean(),
        autopilot: v.boolean(),
        fastlane: v.boolean(),
        /** Der Stand seiner `spec.md`, für `change-a-feature.ts`; leer ohne lesbare Datei. */
        revision: v.string(),
        /** Das Feature „Ohne Feature“, in das Tickets ohne Feature kommen. */
        withoutFeature: v.optional(v.literal(true))
      })
    ),
    tickets: v.array(
      v.strictObject({
        ticket: v.string(),
        feature: v.string(),
        number: v.string(),
        title: v.string(),
        type: v.string(),
        status: v.string(),
        column: v.string(),
        blockedBy: v.array(v.string()),
        openBlockers: v.array(v.string()),
        revision: v.string()
      })
    ),
    unreadable: v.array(v.string()),
    /** Was über den Grenzen des Boards liegt und darum fehlt. */
    truncated: v.strictObject({ features: v.boolean(), ticketsOf: v.array(v.string()) }),
    worktreesKnown
  }),
  reasons: {
    'not-found': BOARD_REASONS['not-found'],
    'board-unavailable': BOARD_REASONS['board-unavailable']
  },
  description:
    'The workflow board of your environment: its columns, features and tickets. Each ticket has its Markdown path ' +
    '("ticket"), status, column, "blockedBy" (04 in the same feature, area/04 in another), of these "openBlockers", ' +
    'and the "revision" that every change needs, such as board.move-ticket; read the file itself for its text. A feature ' +
    'has its own "revision", empty without a spec.md. With "feature" (its id) only ' +
    'that feature. "withoutFeature" marks the feature that takes tickets without one. "unreadable" lists files that could not be read. "truncated" says what the board leaves out: ' +
    '"features" is true above 500 features, "ticketsOf" names the features with more than 2000 tickets. ' +
    'Tickets changed in a Git worktree show that version only while "worktreesKnown" is true; it is false if Git could ' +
    'not list the worktrees, and then only the main folder counts. ' +
    'not-found: no such feature. board-unavailable: the folder of the tickets is missing or unreadable. ' +
    'reply-too-large: the board does not fit in one reply; ask for one feature. If one feature alone is too large, ' +
    'read its files under "issues" in the folder of the feature instead; without a "revision" from here, only the human ' +
    'can change its tickets, in the window.',
  example: { feature: 'checkout' }
})

export const boardCreateTicket = defineOperation({
  id: 'board.create-ticket',
  useCase,
  access: 'control',
  effect: 'write',
  idempotent: false,
  needsApp: true,
  input: v.strictObject({
    ...newTicketFields,
    /** `null`: ohne Feature, dann im Feature „Ohne Feature“ (releases/09). */
    feature: v.nullable(newTicketFields.feature),
    bug: v.optional(v.strictObject(newTicketBug)),
    /** Nur mit `bug`: Bilder für „Was passiert“ (workflow-board/42). */
    images: v.optional(v.pipe(v.array(image), v.maxLength(MAX_TICKET_IMAGES)))
  }),
  output: v.strictObject({
    ticket: v.string(),
    feature: v.string(),
    number: v.string(),
    /** Fehlt, wenn das Board das neue Ticket nicht zeigt: über der Grenze (`overLimit`) oder nicht lesbar. */
    revision: v.optional(v.string()),
    /** Nur `true`: Das Ticket ist angelegt, liegt aber über einer Grenze des Boards (`truncated` in `board.show`). */
    overLimit: v.optional(v.literal(true)),
    worktreesKnown
  }),
  reasons: {
    'not-found': BOARD_REASONS['not-found'],
    'board-unavailable': BOARD_REASONS['board-unavailable'],
    'feature-sunset': BOARD_REASONS['feature-sunset'],
    'image-invalid': BOARD_REASONS['image-invalid'],
    'write-failed': BOARD_REASONS['write-failed']
  },
  description:
    'Creates a ticket in a feature of the board (its id from board.show) with the next free number, as a Markdown ' +
    'file. "feature": null puts it into the feature for tickets without one, which is created if needed; the reply names ' +
    'its folder. "type" is a word like task or bug; "description" becomes one paragraph, line breaks turn into spaces; edit ' +
    'the file for more. For a bug, "bug" says what happens ("actual"), what should happen ("expected") and the "steps" ' +
    'to see it, each a section of the file; "images" are pictures for it, their bytes in base64. The ticket starts as needs-triage; give it ' +
    'another status with board.move-ticket. Calling it again creates another ticket.' +
    MAY_START_RUNS +
    ' "overLimit" in the reply means that the file exists, but the board leaves it out (above 2000 ' +
    'tickets in the feature, or 500 features): there is no "revision", and board.move-ticket does not find it. Do not create it again; ' +
    'tell the human.' +
    ' If "worktreesKnown" in the reply is false, Git could not list the worktrees of your environment: ' +
    'a number used only in one of them was not seen and may now exist twice.' +
    ' not-found: no such feature in the main folder; one that exists only in a Git worktree or that ' +
    'the board leaves out above 500 features does not count. ' +
    'board-unavailable: the folder of the tickets is missing or unreadable. ' +
    'feature-sunset: the feature takes no new work. image-invalid: images without "bug", or one that is not of its ' +
    '"type". write-failed: a file could not be written; "file" in "detail" says which one and why, and what was left.',
  example: { feature: 'checkout', title: 'Pay by invoice', type: 'task', description: 'Offer invoices to companies.' }
})

export const boardMoveTicket = defineOperation({
  id: 'board.move-ticket',
  useCase,
  access: 'control',
  effect: 'write',
  needsApp: true,
  input: v.pipe(
    v.strictObject({ ...ticketAt, column: v.optional(named), status: v.optional(status) }),
    v.forward(
      v.check(({ column, status }) => (column === undefined) !== (status === undefined)),
      ['column']
    )
  ),
  // Dass es genau eins von beiden sein muss, trägt das abgeleitete Schema nicht.
  publishedInput: (derived) => ({ ...derived, oneOf: [{ required: ['column'] }, { required: ['status'] }] }),
  output: changedTicket,
  reasons: {
    ...COMMON_REASONS,
    'column-refused': BOARD_REASONS['column-refused'],
    'in-triage': BOARD_REASONS['in-triage'],
    'ticket-closed': BOARD_REASONS['ticket-closed'],
    'feature-sunset': BOARD_REASONS['feature-sunset'],
    'write-failed': BOARD_REASONS['write-failed']
  },
  description:
    'Moves a ticket like dragging its card, or sets its status. "ticket" is its path and "revision" its revision, ' +
    'both from board.show. Give exactly one of "column" (a column id) and "status". A new status decides the column. ' +
    'A ticket in needs-triage or needs-info stays in the column of that status (in-triage): set another status first. ' +
    'board.resolve-ticket closes and board.archive-ticket archives; wontfix, also undoing it, is up to the human.' +
    MAY_START_RUNS +
    ' ready-for-agent says that an agent may build the ticket. ' +
    'If "worktreesKnown" in the reply is false, Git could not list the worktrees of your environment: ' +
    'the change went to the main folder, and a window that shows the version of a worktree will not show it. ' +
    'not-found: no such ticket. revision-changed: someone changed the file; read the board again and decide anew. ' +
    'column-refused: no such column, or the one of closed tickets. ticket-closed: closed or archived; ' +
    'for a new status also wontfix, which can still change its column. ' +
    'feature-sunset: tickets of this feature keep their column and status. write-failed: the file could not be written.',
  example: {
    ticket: '.scratch/checkout/issues/04-pay-by-invoice.md',
    revision: '9f86d081884c7d65',
    status: 'ready-for-agent'
  }
})
