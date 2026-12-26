/**
 * Anwendungsfall „Über Tickets entscheiden“ (workflow-board/86): abnehmen und zurückgeben, schnell abnehmen, das Ergebnis
 * der unabhängigen Prüfung übernehmen, die Marken `autopilot` und `fastlane` setzen und die unabhängige Prüfung schalten.
 *
 * Alle löst nur der Mensch am Fenster aus (`callers: 'human'`; E124, E132, E258): Mit ihnen gilt Arbeit als geprüft, oder
 * Läufe starten ohne weiteren Klick. Ein Agent bekommt `human-only`, mit jeder Stufe. Rein.
 */
import * as v from 'valibot'
import { filledPath } from '../../contract/values'
import { epicId } from '../../contract/workflow-board'
import { text } from '../../contract/workflow-values'
import { FILE_REASONS } from '../../file-problem'
import { identifier, nativeSessionId } from '../../sessions/native-values'
import { MAX_ASSIGNED_FEATURES } from '../../workflow/feature-fields'
import { confirmations, reviewSelection } from '../../workflow/return-history'
import { decisionAction, noteVersions } from '../../workflow/review-write'
import { COMMON_REASONS, defineOperation } from '../define-operation'
import { BOARD_REASONS } from './work-with-the-board'

const decision = {
  useCase: 'decide-about-tickets',
  access: 'control',
  effect: 'write',
  needsApp: true,
  callers: 'human'
} as const

const FOR_THE_HUMAN = 'For the human only, in the Minimap window: '
const EXAMPLE = { ticket: '.scratch/checkout/issues/04-pay-by-invoice.md', revision: '9f86d081884c7d65' }
const COMMIT = 'c0ffee00c0ffee00c0ffee00c0ffee00c0ffee00'

/** Welches Ticket in welchem Stand; entschieden wird nur über das, was der Nutzer sah. */
const at = { ticket: filledPath, revision: text(128) }
const written = { ticket: v.string(), status: v.string(), revision: v.string() }

/** Warum ein Ticket keine Entscheidung nimmt, gleich welche. */
const TICKET_REASONS = {
  ...COMMON_REASONS,
  'ticket-closed': BOARD_REASONS['ticket-closed'],
  /** Es steht nicht in der Prüfspalte, oder die Spalte, in die es zurück soll, nimmt es nicht. */
  'not-in-review': 'other',
  'feature-sunset': BOARD_REASONS['feature-sunset'],
  'too-large': 'other',
  'write-failed': BOARD_REASONS['write-failed']
} as const
const WHY_NOT =
  ' not-found: no such ticket. revision-changed: someone changed the file. ticket-closed: closed or archived already. ' +
  'not-in-review: the ticket is not in the review column. feature-sunset: its feature is sunset. too-large: the file ' +
  'would become too large. write-failed: the file could not be written; "file" in "detail" says why.'

export const boardDecideTicket = defineOperation({
  ...decision,
  id: 'board.decide-ticket',
  input: v.strictObject({
    ...at,
    /** Jede offene Notiz mit ihrer Fassung: So entscheidet niemand über Notizen, die er nicht sah. */
    notes: noteVersions,
    action: decisionAction,
    /** Kriterien, die der Nutzer selbst bestätigt hat, nach ihrer Stelle. */
    confirmed: v.optional(confirmations),
    /** Der Code, den er sah; ohne zählt nur das Ticket. */
    review: v.optional(reviewSelection)
  }),
  output: v.strictObject({
    ...written,
    /** Abgenommen, oder die gewählten Notizen sind mit der Rückgabe übergeben. */
    handedOff: v.boolean()
  }),
  reasons: {
    ...TICKET_REASONS,
    /** Notizen, Belege oder Übergabe sind nicht mehr die, die er sah, oder eine Prüfung läuft noch. */
    'review-changed': 'conflict',
    'code-changed': 'conflict',
    'chat-pending': 'other',
    'blockers-open': 'other'
  },
  description:
    `${FOR_THE_HUMAN}accepts a ticket in review, which closes it, or returns it with a "task" and the "selected" notes. ` +
    '"notes" lists every open review note with its version, "review" the worktree and commit that were looked at. ' +
    '"handedOff": false after a return means that the notes were not handed over. review-changed: the notes or the ' +
    'hand-off are not the ones shown any more, or a check is still running. code-changed: the code is not the one ' +
    'shown any more. chat-pending: a question in the review chat is not delivered yet. blockers-open: a ticket that ' +
    `blocks it is open.${WHY_NOT}`,
  example: { ...EXAMPLE, notes: [], action: { kind: 'accept' } }
})

export const boardQuickAcceptTicket = defineOperation({
  ...decision,
  id: 'board.quick-accept-ticket',
  idempotent: false,
  input: v.strictObject({
    ...at,
    worktree: filledPath,
    head: text(64),
    /** Die Läufe, die der Nutzer als bestanden sah. */
    runs: v.pipe(v.array(text(256)), v.nonEmpty(), v.maxLength(10_000))
  }),
  output: v.strictObject({
    ...written,
    /** Für `board.undo-quick-acceptance`. */
    token: v.pipe(v.string(), v.uuid()),
    /** Millisekunden seit 1970. */
    expiresAt: v.number()
  }),
  reasons: {
    'revision-changed': COMMON_REASONS['revision-changed'],
    /** Es geht nur über den Dialog, also über `board.decide-ticket`. */
    'not-verified': 'other',
    'write-failed': BOARD_REASONS['write-failed']
  },
  description:
    `${FOR_THE_HUMAN}accepts a ticket without the dialog, if Minimap finds every check passed for the commit "head" in ` +
    '"worktree" and nothing open. "runs" are the passed runs that were shown. "token" takes it back with ' +
    'board.undo-quick-acceptance until "expiresAt". not-verified: something is open or not proven, use ' +
    'board.decide-ticket. revision-changed: someone changed the file. write-failed: the file could not be written.',
  example: { ...EXAMPLE, worktree: '/work/checkout', head: COMMIT, runs: ['run-1'] }
})

export const boardAdoptIndependentReview = defineOperation({
  ...decision,
  id: 'board.adopt-independent-review',
  input: v.strictObject({
    ...at,
    session: nativeSessionId,
    /** Die Fassung des Codes, für die der Bericht gilt. */
    reviewed: identifier
  }),
  output: v.strictObject(written),
  reasons: { ...TICKET_REASONS, 'review-changed': 'conflict' },
  description:
    `${FOR_THE_HUMAN}writes the verdict of the independent review into the ticket as a comment; the ticket stays open. ` +
    '"session" and "reviewed" name the report from board.independent-review. review-changed: there is no complete ' +
    `report of this session for the current code, or its verdict is in the ticket already.${WHY_NOT}`,
  example: { ...EXAMPLE, session: '4b1d5f0e-3c1a-4d52-9d3e-0a6f2f6f9f10', reviewed: 'c0ffee' }
})

const features = v.pipe(
  v.array(v.pipe(v.string(), v.nonEmpty(), v.maxLength(200))),
  v.minLength(1),
  v.maxLength(MAX_ASSIGNED_FEATURES)
)
const marked = v.strictObject({
  features: v.array(
    v.strictObject({
      feature: v.string(),
      /** Der neue Stand seiner `spec.md`; fehlt, wenn das Feature blieb, wie es war. */
      revision: v.optional(v.string()),
      reason: v.optional(v.picklist(['not-found', 'outside-scope', 'revision-changed', 'write-failed'])),
      file: v.optional(v.strictObject({ reason: v.picklist(FILE_REASONS), entry: v.string() }))
    })
  )
})
const EACH =
  ' The reply says for each feature its new "revision", or in "reason" why it stayed as it was; one that fails does not ' +
  'stop the others.'

export const boardSetFeatureAutopilot = defineOperation({
  ...decision,
  id: 'board.set-feature-autopilot',
  input: v.pipe(
    v.strictObject({ autopilot: v.boolean(), features: v.optional(features), epic: v.optional(epicId) }),
    v.forward(
      v.check((input) => (input.features === undefined) !== (input.epic === undefined)),
      ['features']
    )
  ),
  // Dass es genau eins von beiden sein muss, trägt das abgeleitete Schema nicht.
  publishedInput: (derived) => ({ ...derived, oneOf: [{ required: ['features'] }, { required: ['epic'] }] }),
  output: marked,
  reasons: {},
  description:
    `${FOR_THE_HUMAN}sets or removes the mark autopilot in the spec.md of features, or of every active feature of an ` +
    `"epic". Agents then build their tickets without another click.${EACH}`,
  example: { autopilot: true, features: ['checkout'] }
})

export const boardSetFeatureFastlane = defineOperation({
  ...decision,
  id: 'board.set-feature-fastlane',
  input: v.strictObject({ fastlane: v.boolean(), features }),
  output: marked,
  reasons: {},
  description:
    `${FOR_THE_HUMAN}sets or removes the mark fastlane in the spec.md of features; their work goes first.${EACH}`,
  example: { fastlane: true, features: ['checkout'] }
})

export const boardSetIndependentReview = defineOperation({
  ...decision,
  id: 'board.set-independent-review',
  input: v.strictObject({ enabled: v.boolean() }),
  output: v.strictObject({ enabled: v.boolean() }),
  reasons: { 'switch-unreadable': 'other', 'write-failed': BOARD_REASONS['write-failed'] },
  description:
    `${FOR_THE_HUMAN}switches the independent review of your environment. While it is on, a ticket that enters the ` +
    'review column starts a review run without another click. The switch is stored on this computer, never in the ' +
    'project. switch-unreadable: the stored switches cannot be read, so the review counts as off. write-failed: it ' +
    'could not be saved.',
  example: { enabled: true }
})
