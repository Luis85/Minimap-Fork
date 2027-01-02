/**
 * Anwendungsfall „Dem Board folgen“ (workflow-board/71): Board, Konfiguration, Session-Vorlagen und Projektkarte als
 * Ströme, mit oder ohne Fenster. Das Fenster zeigt sein Board aus denselben Strömen; `board.show` bleibt das eine Lesen
 * für einen Agenten.
 *
 * Das Board schickt nach dem Stand nur, was sich änderte (`src/shared/workflow/board-change.ts`); die übrigen drei sind
 * klein und schicken den ganzen neuen Stand. Rein.
 */
import * as v from 'valibot'
import { configState, feature, snapshot } from '../../contract/workflow-board'
import { ticket } from '../../contract/workflow-values'
import { templateLists } from '../../contract/workflow-templates'
import { schemaOf } from '../../contract/define'
import { mapDataSchema } from '../../project-map'
import type { BoardChange } from '../../workflow/board-change'
import { newTicketFields } from '../../workflow/new-ticket'
import { defineOperation } from '../define-operation'

const useCase = 'watch-the-board'
const nothing = v.strictObject({})
/** Die Folge aller Pfade, nur wenn sie sich änderte. */
const order = v.optional(v.array(v.string()))

/** Dieselben Felder wie im Stand, außer Features und Tickets. */
const boardChange = schemaOf<BoardChange>()(
  v.object({
    ...snapshot.entries,
    features: v.object({ changed: v.array(feature), order }),
    tickets: v.object({ changed: v.array(ticket), order })
  })
)

export const boardWatch = defineOperation({
  id: 'board.watch',
  kind: 'stream',
  useCase,
  access: 'see',
  effect: 'read',
  needsApp: true,
  input: v.strictObject({ feature: v.optional(newTicketFields.feature) }),
  snapshot,
  change: boardChange,
  reasons: {},
  description:
    'Follows the workflow board of your environment, with or without a Minimap window. First the whole board: features ' +
    'and tickets with their full text, criteria and sessions; a ticket changed in a Git worktree shows that version and ' +
    'names it in "worktree". Then one element per change: "features" and "tickets" carry only new and changed entries ' +
    'in "changed", and "order", the paths of all entries that exist now, only if entries came, went or moved; the other ' +
    'fields replace the old ones. "ticketOrder" is the order of single tickets (board.ticket-order), if someone set one. "worktreesUnread" is true while a worktree cannot be read in full: what is missing here may be there. "problem" says why the folder of the tickets cannot be read. With "feature" (its id) ' +
    'only that feature, empty until it exists. For one look use board.show, which is much smaller. ' +
    'reply-too-large: the board does not fit; follow one feature. environment-not-open: the environment was closed.',
  example: { feature: 'checkout' }
})

export const boardWatchConfig = defineOperation({
  id: 'board.watch-config',
  kind: 'stream',
  useCase,
  access: 'see',
  effect: 'read',
  needsApp: true,
  input: nothing,
  snapshot: configState,
  change: configState,
  reasons: {},
  description:
    'Follows the configuration of the workflow board: folder of the tickets, columns, which status goes to which ' +
    'column, epics, priorities and prompts. "source" says whether it comes from .minimap/workflow.json ("repo") or from ' +
    'the settings of Minimap ("local"), "revision" is what board.save-config needs. First the whole configuration, then the whole one again after each change.'
})

export const boardWatchTemplates = defineOperation({
  id: 'board.watch-templates',
  kind: 'stream',
  useCase,
  access: 'see',
  effect: 'read',
  needsApp: true,
  input: nothing,
  snapshot: templateLists,
  change: templateLists,
  reasons: {},
  description:
    'Follows the session templates: "repo" from .minimap/templates/, "local" from the data folder of Minimap, which ' +
    'only the human sees (always empty for you), and "invalid" files. First all templates, then all again after ' +
    'each change.'
})

export const boardWatchMap = defineOperation({
  id: 'board.watch-map',
  kind: 'stream',
  useCase,
  access: 'see',
  effect: 'read',
  needsApp: true,
  input: v.strictObject({ days: v.pipe(v.number(), v.safeInteger(), v.minValue(0), v.maxValue(36_500)) }),
  snapshot: mapDataSchema,
  change: mapDataSchema,
  reasons: {},
  description:
    'Follows the project map of your environment: ideas, features, tickets, agent sessions, Git worktrees and pull ' +
    'requests and how they belong together. "days" limits it to sessions active in that many days. ' +
    'First the whole map, then the whole map again after each change.',
  example: { days: 30 }
})
