/**
 * Der Speicher der Entscheidungsläufe des Autopiloten (agent-driven-interactions/22, Q47): je Umgebung eine Liste in
 * `userData/autopilot-decisions.json` (`folderEntries`), gelesen mit Valibot (`waiting-runs.ts`). Ein ungültiger Eintrag
 * fällt weg, eine ungültige Datei gilt als leer. Jede Änderung läuft in einem Zug über `AppData.update`: Zwei Koordinatoren (zwei
 * Fenster, ein Neustart) schreiben darum nie beide, und `update` schreibt nur, wenn der Lauf noch genau dem erwarteten
 * gleicht, verglichen ohne Rücksicht auf die Reihenfolge der Schlüssel.
 */
import * as v from 'valibot'
import type { PathPlatform } from '../../../shared/path-containment'
import {
  finishedDecision,
  type AutopilotDecisionRequest,
  type AutopilotDecisionRun,
  type AutopilotDecisionRuns
} from '../../ports/autopilot-decisions'
import { APP_FILES, type AppData } from '../../ports/app-data'
import type { Logger } from '../../ports/logger'
import { orUndefined } from '../../../shared/util/lenient'
import { folderEntries } from './folder-entries'
import { text, waitingRunFields, waitingRuns } from './waiting-runs'

const runSchema = v.object({
  ...waitingRunFields,
  interactionId: text(200),
  release: v.union([
    v.object({
      field: text(200),
      values: v.pipe(v.array(text(200)), v.minLength(1), v.maxLength(20)),
      version: v.exactOptional(v.number())
    }),
    v.object({ anyAnswer: v.literal(true), version: v.exactOptional(v.number()) })
  ]),
  phase: v.picklist(['active', 'holding', 'waiting', 'resuming', 'resumed', 'delivered', 'refused', 'uncertain']),
  waitingSince: orUndefined(v.number()),
  dueAt: orUndefined(v.number()),
  spent: v.optional(v.array(text(200))),
  taken: orUndefined(v.array(text(200))),
  released: v.optional(v.object({ eventId: text(200), version: v.number() })),
  refused: v.optional(text(200))
})

const sameRun = (left: AutopilotDecisionRequest, right: AutopilotDecisionRequest) =>
  left.sessionId === right.sessionId && left.interactionId === right.interactionId && left.startedAt === right.startedAt

/**
 * Was frühere Läufe derselben Interaktion verbraucht haben: ihre Freigaben, deren eigene verbrauchte und was ihnen ein anderer
 * nahm, denn der kann schon aus dem Speicher gefallen sein (E358).
 */
function spentBy(runs: readonly AutopilotDecisionRun[], interactionId: string): string[] {
  const ids = runs
    .filter((run) => run.interactionId === interactionId)
    .flatMap((run) => [...(run.spent ?? []), ...(run.taken ?? []), ...(run.released ? [run.released.eventId] : [])])
  return [...new Set(ids)]
}

const withTaken = (run: AutopilotDecisionRun, eventId: string): AutopilotDecisionRun => ({
  ...run,
  taken: [...new Set([...(run.taken ?? []), eventId])]
})

/**
 * Eine Freigabe gilt nur für einen Lauf (E358), auch wenn mehrere schon warteten, als sie kam: Der erste nimmt sie, für jeden
 * anderen wartenden ist sie damit vergeben. Einen, der gerade fortsetzt, ändert sie nicht: Sein Ausgang fände ihn sonst nicht. Kommt einer zu spät, bleibt er, wie er war, und wartet auf eine neue.
 */
function claimed(runs: AutopilotDecisionRun[], index: number, before: AutopilotDecisionRun) {
  const { interactionId, phase, released } = runs[index]!
  if (!released || before.released?.eventId === released.eventId) return { runs, result: true }
  const others = runs.filter((run, at) => at !== index && run.interactionId === interactionId)
  const isUsed = others.some((run) => run.released?.eventId === released.eventId)
  // `delivered` stellt nur fest, dass der Agent die Antwort schon hat.
  if (isUsed && phase === 'resuming')
    return { runs: runs.with(index, withTaken(before, released.eventId)), result: false }
  const open = new Set(
    others.filter(
      (run) => !finishedDecision(run) && run.phase !== 'resuming' && run.released?.eventId !== released.eventId
    )
  )
  return { runs: runs.map((run) => (open.has(run) ? withTaken(run, released.eventId) : run)), result: true }
}

export function createAutopilotDecisionStore(
  appData: AppData,
  log: Pick<Logger, 'error'>,
  platform: PathPlatform
): AutopilotDecisionRuns {
  const entries = folderEntries(appData, APP_FILES.autopilotDecisions, { platform, log, name: 'autopilot.decisions' })

  const runs = waitingRuns<AutopilotDecisionRun>(entries, runSchema, finishedDecision, claimed)
  return {
    list: runs.list,
    update: runs.update,
    register: (root, request) =>
      runs.register(
        root,
        (run) => sameRun(run, request),
        (known) => {
          const spent = spentBy(known, request.interactionId)
          return { ...request, phase: 'active', ...(spent.length > 0 && { spent }) }
        }
      )
  }
}
