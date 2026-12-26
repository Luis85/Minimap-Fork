/**
 * Aus den Änderungen eines Chats wird ein Draft-PR (remote-control/212): was hineinkäme, der Auftrag vom Handy und warum
 * es nicht ging. Wohin er ginge, sagt `RemoteTarget`, wie bei einer Idee.
 */
import * as v from 'valibot'
import { publishReasons, publishTarget, pullNumber } from './publish'

/**
 * Wie `PublishReason`, dazu `main`: Der Chat arbeitet im Hauptordner. `shared`: Im selben Worktree arbeitete ein Chat aus
 * einem anderen Gespräch. `foreign` heißt hier: Der Branch enthält Commits von vor diesem Worktree, die nicht im
 * Hauptbranch sind. `changed`: Seit dem Ansehen änderte sich etwas.
 */
const workReasons = [...publishReasons, 'main', 'shared'] as const
export type WorkReason = (typeof workReasons)[number]
const refused = v.object({ reason: v.picklist(workReasons) })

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

/** `number`: Es gibt ihn schon. */
export const remoteWork = v.union([remoteWorkShown, v.object({ number: pullNumber }), refused])
export type RemoteWork = v.InferOutput<typeof remoteWork>

/** Der Auftrag nennt, was das Handy zeigte. `request`: Derselbe Aufruf legt nie zweimal an. */
export const remoteWorkOrder = v.strictObject({ ...publishTarget.entries, title, version })
export type RemoteWorkOrder = v.InferOutput<typeof remoteWorkOrder>

export const remoteWorkDone = v.union([v.object({ number: pullNumber }), refused])
export type RemoteWorkDone = v.InferOutput<typeof remoteWorkDone>
