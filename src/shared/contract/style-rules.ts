/**
 * Vertrag der Übergabe der Designregeln einer beantworteten Stilauswahl (agent-driven-interactions/48): `preview`
 * liest nur; Abbrechen heißt, `handOver` nicht zu senden. `handOver` nennt Ziel, Fassung und den Stand der Datei aus
 * der Vorschau und ist ausdrücklich bestätigt. Den Text baut der Hauptprozess aus der gesendeten Antwort, nie aus der
 * Oberfläche. Eine Frage einer anderen Umgebung ist `unauthorized`.
 */
import * as v from 'valibot'
import { counterSchema, interactionIdSchema } from '../interactions/ids'
import { STYLE_RULE_TARGETS } from '../interactions/quick/style-rules'
import { INTERACTION_REASONS } from '../interactions/reasons'
import { request } from './define'
import { diffView } from './git'

const refused = v.object({ reason: v.picklist(INTERACTION_REASONS), path: v.optional(v.string()) })
const text = (max: number) => v.pipe(v.string(), v.maxLength(max))
const target = v.picklist(STYLE_RULE_TARGETS)

export const styleRules = {
  /** Ziel, gelesener Stand und Diff der Übergabe nach `target`; ändert nichts. */
  preview: request('style-rules.preview', {
    in: v.object({ interactionId: interactionIdSchema, version: counterSchema, target }),
    out: v.union([
      v.object({ target, path: text(500), fileVersion: v.nullable(text(200)), diff: diffView, adopted: v.boolean() }),
      refused
    ]),
    reads: true
  }),
  /** Übergibt nach Bestätigung; ins Projekt nur gegen `fileVersion` der Vorschau. */
  handOver: request('style-rules.hand-over', {
    in: v.object({
      interactionId: interactionIdSchema,
      version: counterSchema,
      target,
      fileVersion: v.nullable(text(200)),
      confirmed: v.literal(true)
    }),
    out: v.union([v.object({ written: v.boolean(), prototypeId: v.optional(text(200)) }), refused])
  })
}
