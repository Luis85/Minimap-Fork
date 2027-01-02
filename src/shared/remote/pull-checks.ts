/** Eigene Checks eines Pull Requests vom Handy aus (checks/21). Rein. */
import * as v from 'valibot'
import { PULL_CHECK_REFUSALS, pullCheckChangeSchema } from '../pr-checks'

/** `pull`: seine Kennung in der Liste des Handys. Vor dem Löschen hat der Mensch ein zweites Mal bestätigt. */
export const remotePullCheckOrder = v.pipe(
  v.strictObject({
    pull: v.pipe(v.string(), v.uuid()),
    change: pullCheckChangeSchema,
    confirmed: v.exactOptional(v.literal(true))
  }),
  v.check(({ change, confirmed }) => confirmed === true || change.kind !== 'remove')
)
export type RemotePullCheckOrder = v.InferOutput<typeof remotePullCheckOrder>

/** Mit `pushed` ist er gespeichert und committet, bei `true` auch gepusht. */
export const remotePullCheckDone = v.union([
  v.object({ pushed: v.boolean() }),
  v.object({ reason: v.picklist(PULL_CHECK_REFUSALS) })
])
export type RemotePullCheckDone = v.InferOutput<typeof remotePullCheckDone>
