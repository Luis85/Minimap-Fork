/** Die Zeile einer Seite, die ein Agent angelegt hat (remote-control/143): in der Liste und als Karte im Chat. */
import * as v from 'valibot'
import { PURPOSES } from '../interactions/purposes'

const ago = v.pipe(v.number(), v.minValue(0))

export const remotePageRow = v.object({
  id: v.string(),
  title: v.string(),
  purpose: v.picklist(PURPOSES),
  /** Name des offenen Projekts. */
  project: v.string(),
  /** So lange gibt es die gezeigte Fassung schon. */
  changedMs: ago,
  /** Es gab schon eine frühere. */
  revised: v.optional(v.literal(true)),
  /** Die Aufbewahrungsfrist hat sie entfernt (remote-control/256): Es bleibt nur, dass es sie gab. */
  gone: v.optional(v.literal(true))
})
export type RemotePageRow = v.InferOutput<typeof remotePageRow>
