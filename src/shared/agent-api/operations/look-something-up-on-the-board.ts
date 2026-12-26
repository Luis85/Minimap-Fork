/**
 * Anwendungsfall „Etwas am Board nachschlagen“ (workflow-board/71): einzelne Fragen, die eine Antwort haben und keinen
 * Strom brauchen. Jede läuft ohne Fenster und nennt nur, was im Ordner des Aufrufers liegt. Rein.
 */
import * as v from 'valibot'
import { absolutePathSchema } from '../../brands'
import { schemaOf } from '../../contract/define'
import { path } from '../../contract/values'
import { rootProblem } from '../../contract/workflow-board'
import { seedEntries, templateOrigin } from '../../contract/workflow-templates'
import { featurePlansSchema } from '../../project-map'
import { ticketImageTypes, type TicketImageType } from '../../workflow/model'
import { reviewHistory } from '../../workflow/review-history'
import { COMMON_REASONS, defineOperation } from '../define-operation'

const useCase = 'look-something-up-on-the-board'
const read = { useCase, access: 'see', effect: 'read', needsApp: true } as const
/** So viele Pfade nimmt `board.check-files` höchstens auf einmal. */
const MAX_PATHS = 200

export const boardCheckRoot = defineOperation({
  ...read,
  id: 'board.check-root',
  input: v.strictObject({ root: path }),
  output: v.strictObject({ problem: v.nullable(rootProblem) }),
  reasons: {},
  description:
    'Whether a folder of your environment can be the folder of the tickets, without saving anything. "root" is its path ' +
    'relative to the environment. "problem" is null if it can; missing means that it does not exist yet.',
  example: { root: '.scratch' }
})

export const boardTicketImage = defineOperation({
  ...read,
  id: 'board.ticket-image',
  image: true,
  input: v.strictObject({
    ticket: v.pipe(path, v.nonEmpty()),
    src: v.pipe(v.string(), v.nonEmpty(), v.maxLength(1_000))
  }),
  output: v.strictObject({
    mimeType: schemaOf<TicketImageType>()(v.picklist(ticketImageTypes)),
    bytes: v.pipe(v.number(), v.safeInteger(), v.minValue(1)),
    /** Der Ordner des Worktrees, dessen Fassung des Tickets gilt; `null`: die Umgebung selbst. */
    worktree: v.nullable(absolutePathSchema)
  }),
  reasons: { missing: 'absent', refused: 'other', 'too-large': 'other' },
  description:
    'An image that a ticket links, for example a screenshot of a bug. "ticket" is the path of the ticket from ' +
    'board.show, "src" the target as written in its Markdown. The image comes as image content (on the CLI into the ' +
    'file from --out); the value names its type and size. missing: no such file. refused: not a PNG, JPEG, WebP or GIF ' +
    'next to that ticket. too-large: above 10 MB; reply-too-large: too large for one reply, read the file instead.'
})

export const boardPlanTemplates = defineOperation({
  ...read,
  id: 'board.plan-templates',
  input: v.strictObject({ origin: templateOrigin }),
  output: v.strictObject({ entries: seedEntries }),
  reasons: {},
  description:
    'Which of the built-in session templates would be created as files, and which are skipped because they exist ' +
    'or may not be written. Writes nothing. "origin": "repo" for .minimap/templates/; "local" is the data folder of ' +
    'Minimap, only for the human (outside-scope).',
  example: { origin: 'repo' }
})

export const boardCheckFiles = defineOperation({
  ...read,
  id: 'board.check-files',
  input: v.strictObject({ paths: v.pipe(v.array(path), v.maxLength(MAX_PATHS)) }),
  output: v.strictObject({ files: v.array(v.strictObject({ path: v.string(), exists: v.boolean() })) }),
  reasons: {},
  description:
    'Which of these files and folders exist in your environment, for example the references of a ticket. At most ' +
    '200 paths relative to the environment; one outside of it does not exist here.',
  example: { paths: ['docs/checkout.md'] }
})

export const boardFeaturePlans = defineOperation({
  ...read,
  id: 'board.feature-plans',
  input: v.strictObject({ feature: v.pipe(v.string(), v.nonEmpty(), v.maxLength(500)) }),
  output: featurePlansSchema,
  reasons: { unavailable: 'other' },
  description:
    'The plans of a feature that carry requirements with IDs: each requirement with the tickets that name it and how ' +
    'many of their criteria are proven, and the gates of the plan. "feature" is its id from board.show; an unknown ' +
    'feature has no plans. unavailable: the plans could not be read.',
  example: { feature: 'checkout' }
})

export const boardReviewHistory = defineOperation({
  ...read,
  id: 'board.review-history',
  input: v.strictObject({}),
  output: reviewHistory,
  reasons: { unavailable: 'other', 'not-deleted': 'other' },
  description:
    'What the review of tickets found over time: objections, findings, repeated checks and reopened tickets, each ' +
    'with its time in milliseconds and a hash instead of the ticket. "enabled" says whether Minimap records it. ' +
    'unavailable: it could not be read. not-deleted: recording is off, but the old entries could not be deleted yet.'
})

export const boardTicketCopy = defineOperation({
  ...read,
  id: 'board.ticket-copy',
  input: v.strictObject({ ticket: v.pipe(path, v.nonEmpty()) }),
  output: v.strictObject({
    /** Der Ordner des Worktrees, dessen Fassung gilt; `null`: Es gilt die im Hauptordner (main). */
    worktree: v.nullable(absolutePathSchema),
    file: absolutePathSchema
  }),
  reasons: { 'not-found': COMMON_REASONS['not-found'] },
  description:
    'Which file of a ticket counts: an active worktree can hold a newer version of it than the main folder. "ticket" is ' +
    'its path from board.show, "file" the full path of the file that the board shows and changes, "worktree" the folder ' +
    'of the worktree it is in, or null if it is the one of the main folder. not-found: no such ticket.',
  example: { ticket: '.scratch/checkout/issues/04-pay-by-invoice.md' }
})
