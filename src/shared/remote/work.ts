/**
 * Aus den Änderungen eines Chats wird ein Draft-PR (remote-control/212): was hineinkäme, der Auftrag vom Handy und warum
 * es nicht ging. Wohin er ginge, sagt `RemoteTarget`, wie bei einer Idee.
 */
import * as v from 'valibot'
import { publishReasons, publishTarget, pullNumberSchema } from './publish'
import { remotePull } from './pulls'

/**
 * Wie `PublishReason`, dazu `main`: Der Chat arbeitet im Hauptordner. `shared`: Im selben Worktree arbeitete ein Chat aus
 * einem anderen Gespräch. `foreign` heißt hier: Der Branch enthält Commits von vor diesem Worktree, die nicht im
 * Hauptbranch sind. `changed`: Seit dem Ansehen änderte sich etwas.
 */
const workReasons = [...publishReasons, 'main', 'shared'] as const
export type WorkReason = (typeof workReasons)[number]
const refused = v.object({ reason: v.picklist(workReasons) })
/** `total`: So viele Dateien ändert der Branch trotzdem (remote-control/277); fehlt, wo das nicht feststeht. */
const withheld = v.object({ ...refused.entries, total: v.optional(v.number()) })

const title = v.pipe(v.string(), v.trim(), v.nonEmpty(), v.maxLength(200))
const version = v.pipe(v.string(), v.regex(/^[a-f0-9]{64}$/))

/** So viele Dateien nennt der Rechner; `total` zählt alle. */
export const WORK_FILES = 200
const remoteWorkShown = v.object({
  title,
  files: v.pipe(v.array(v.string()), v.maxLength(WORK_FILES)),
  total: v.number(),
  /** Bindet den Auftrag an das, was hier steht. */
  version
})
export type RemoteWorkShown = v.InferOutput<typeof remoteWorkShown>

/** Es gibt schon einen offenen. `number` fehlt, solange ihn nur Git kennt, `pull`, solange die Liste ihn nicht führt. */
const remoteWorkExists = v.object({
  exists: v.literal(true),
  number: v.optional(pullNumberSchema),
  pull: v.optional(remotePull)
})
export const remoteWork = v.union([remoteWorkShown, remoteWorkExists, withheld])
export type RemoteWork = v.InferOutput<typeof remoteWork>

/** Der Auftrag nennt, was das Handy zeigte. `request`: Derselbe Aufruf legt nie zweimal an. */
export const remoteWorkOrder = v.strictObject({ ...publishTarget.entries, title, version })
export type RemoteWorkOrder = v.InferOutput<typeof remoteWorkOrder>

export const remoteWorkDone = v.union([v.object({ number: pullNumberSchema }), refused])
export type RemoteWorkDone = v.InferOutput<typeof remoteWorkDone>
