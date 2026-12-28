/** Bis wohin ein Handy einen Chat gezeigt hat (remote-control/294): die Session und die Nummer ihres letzten Ereignisses. */
import * as v from 'valibot'

export const remoteSeen = v.strictObject({
  /** Unter der Kennung, die das Handy kennt. */
  session: v.pipe(v.string(), v.nonEmpty(), v.maxLength(200)),
  sequence: v.pipe(v.number(), v.safeInteger(), v.minValue(0))
})
export type RemoteSeen = v.InferOutput<typeof remoteSeen>
