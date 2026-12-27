/**
 * Was Minimap von Pull Requests beobachtet, solange ein Autopilot auf `pull-requests.*` hört (workflows/71, ADR 0050):
 * die Kennungen der Ereignisse und der Stand des regelmäßigen Lesens.
 */
import * as v from 'valibot'
import type { AgentStream } from './agent-api/define-operation'
import { payloadWord } from './contract/events/define'

/** Die Nummer eines Pull Requests als Kennung: Eine Nutzlast trägt keine Zahl. */
export const pullRequestNumber = v.pipe(
  v.string(),
  v.maxLength(15),
  v.regex(/^[1-9][0-9]*$/),
  v.brand('PullRequestNumber')
)

/** Der Name eines Labels, eine Zeile; GitHub erlaubt höchstens 50 Zeichen. */
export const labelName = v.pipe(payloadWord, v.maxLength(200), v.brand('LabelName'))

export const CHECK_RESULTS = ['passed', 'failed'] as const
export const REVIEW_VERDICTS = ['approved', 'changes'] as const
/** Ob, wer kommentiert, im Repository schreiben darf. */
export const COMMENT_AUTHORS = ['writer', 'outsider'] as const

/**
 * Warum das letzte Lesen scheiterte: ohne Netz, nicht angemeldet, Anfragegrenze, kein GitHub-Remote, sonst nicht
 * erreichbar (auch: `gh` fehlt, kein Zugriff auf das Repository).
 */
export const PR_WATCH_REASONS = ['offline', 'signed-out', 'rate-limit', 'no-repository', 'unavailable'] as const
export type PrWatchReason = (typeof PR_WATCH_REASONS)[number]

/** `on`: Etwas hört auf Pull Requests, Minimap liest. `at`: das letzte gelungene Lesen in Millisekunden seit 1970. */
export const prWatchStateSchema = v.object({
  on: v.boolean(),
  at: v.nullable(v.number()),
  reason: v.exactOptional(v.picklist(PR_WATCH_REASONS))
})
export type PrWatchState = v.InferOutput<typeof prWatchStateSchema>

/** Der Strom dazu, wie die Oberfläche ihn abonniert: Der Kern dort importiert die Erweiterung nicht. */
export type PrWatchStream = AgentStream<
  'pull-requests.watch-state',
  v.StrictObjectSchema<Record<never, never>, undefined>,
  typeof prWatchStateSchema,
  typeof prWatchStateSchema,
  never
>
