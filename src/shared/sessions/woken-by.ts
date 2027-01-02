/**
 * Warum Minimap einen Chat weckte (remote-control/233). Es steht am Auftrag, nicht im Text: Schreibt ein Mensch oder ein
 * Agent denselben Text, bleibt er eine gewöhnliche Nachricht.
 */
import * as v from 'valibot'

export const wokenBy = v.variant('by', [
  /** Ohne `event` ist nur bekannt, dass eines eintrat. `number`: der Pull Request. */
  v.object({ by: v.literal('event'), event: v.optional(v.string()), number: v.optional(v.string()) }),
  v.object({ by: v.literal('file'), file: v.string() }),
  v.object({ by: v.literal('daily'), time: v.string() }),
  v.object({ by: v.literal('again'), reason: v.string() }),
  /** Der Nutzer beantwortete eine Frage, auf die der Agent nicht mehr wartete (remote-control/432). */
  v.object({ by: v.literal('answer'), question: v.string() })
])
export type WokenBy = v.InferOutput<typeof wokenBy>
/** Alles, was mit einer Weckung kam. */
export const wokenList = v.pipe(v.array(wokenBy), v.nonEmpty())
