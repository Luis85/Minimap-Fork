/**
 * Der Stand des Boards und seine Konfiguration als Schemas (workflow-board/71): für die Einträge des Fensters
 * (`workflow.ts`) und die Operationen `board.*` (`src/shared/agent-api/operations/watch-the-board.ts`), damit beide
 * dieselbe Form tragen.
 */
import * as v from 'valibot'
import {
  isEpicId,
  MAX_COLUMN_TITLE,
  MAX_COLUMNS,
  MAX_EPIC_DESCRIPTION,
  MAX_EPIC_TITLE,
  MAX_EPICS,
  MAX_PROMPT_TEMPLATE,
  MAX_WORKTREE_LOCATION
} from '../workflow/config'
import { MAX_FEATURE_ID, MAX_PRIORITY_FEATURES } from '../workflow/priority'
import {
  columnColors,
  triageStatuses,
  type Feature,
  type RootProblem,
  type WorkflowConfig,
  type WorkflowConfigState,
  type WorkflowSnapshot
} from '../workflow/model'
import { schemaOf } from './define'
import { entry, path, sessionId } from './values'
import { columnId, text, ticket } from './workflow-values'

/** Eine Prioritätsliste (workflow-board/60): dieselben Grenzen wie `featureIdList`. */
const priorityList = v.pipe(
  v.array(v.pipe(v.string(), v.nonEmpty(), v.maxLength(MAX_FEATURE_ID))),
  v.maxLength(MAX_PRIORITY_FEATURES)
)

export const epicId = v.pipe(
  v.string(),
  v.check((id) => isEpicId(id))
)
export const boardConfig = schemaOf<WorkflowConfig>()(
  v.object({
    root: path,
    columns: v.pipe(
      v.array(v.object({ id: columnId, title: text(MAX_COLUMN_TITLE), color: v.picklist(columnColors) })),
      v.maxLength(MAX_COLUMNS)
    ),
    mapping: v.object(
      Object.fromEntries(triageStatuses.map((status) => [status, columnId])) as Record<
        (typeof triageStatuses)[number],
        typeof columnId
      >
    ),
    fallback: columnId,
    sessionTarget: columnId,
    prompt: text(MAX_PROMPT_TEMPLATE),
    ticketSession: v.boolean(),
    featureSession: v.boolean(),
    featurePrompt: text(MAX_PROMPT_TEMPLATE),
    boardPrompt: text(MAX_PROMPT_TEMPLATE),
    /** Dieselben Grenzen wie `normalizeConfig`, damit jede gelesene Konfiguration auch gespeichert werden kann. */
    epics: v.pipe(
      v.array(
        v.object({
          id: epicId,
          title: v.pipe(v.string(), v.trim(), v.nonEmpty(), v.maxLength(MAX_EPIC_TITLE)),
          description: text(MAX_EPIC_DESCRIPTION),
          features: priorityList
        })
      ),
      v.maxLength(MAX_EPICS)
    ),
    looseFeatures: priorityList,
    worktreeDefault: v.boolean(),
    worktreeLocation: text(MAX_WORKTREE_LOCATION)
  })
)

// Was der Hauptprozess schickt: nur der Aufbau, ohne die Grenzen der Eingaben.

export const rootProblem = schemaOf<RootProblem>()(
  v.picklist(['invalid', 'outside', 'missing', 'not-folder', 'unreadable'])
)

export const feature = schemaOf<Feature>()(
  v.object({
    id: v.string(),
    path: entry,
    title: v.string(),
    description: v.string(),
    hasSpec: v.boolean(),
    hasMap: v.boolean(),
    hasIssues: v.boolean(),
    sunset: v.boolean(),
    sunsetReason: v.string(),
    epic: v.string(),
    ideas: v.exactOptional(v.array(v.string())),
    studio: v.exactOptional(v.string()),
    withoutFeature: v.exactOptional(v.literal(true)),
    sessions: v.array(sessionId),
    specHash: v.string(),
    autopilot: v.boolean(),
    fastlane: v.boolean()
  })
)

export const snapshot = schemaOf<WorkflowSnapshot>()(
  v.object({
    root: v.string(),
    problem: v.optional(rootProblem),
    features: v.array(feature),
    tickets: v.array(ticket),
    unreadable: v.array(v.string()),
    truncated: v.optional(v.object({ features: v.boolean(), ticketsOf: v.array(v.string()) })),
    reviewSince: v.optional(v.record(v.string(), v.number())),
    doneInMain: v.optional(v.array(v.string())),
    worktrees: v.optional(v.array(v.string())),
    worktreesUnread: v.optional(v.boolean()),
    ticketOrder: v.optional(
      v.object({
        tickets: v.array(v.string()),
        revision: v.string(),
        problem: v.optional(v.picklist(['invalid', 'version']))
      })
    )
  })
)

/** Die Konfiguration mit den Grenzen von `boardConfig`: Was der Hauptprozess liest, ist normalisiert (`normalizeConfig`). */
export const configState = schemaOf<WorkflowConfigState>()(
  v.object({
    config: boardConfig,
    source: v.picklist(['repo', 'local']),
    hash: v.optional(v.string()),
    revision: v.optional(v.string()),
    problem: v.optional(v.picklist(['invalid', 'version']))
  })
)
