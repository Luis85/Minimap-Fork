/**
 * Vertrag des App-Rahmens der Interaktionsseiten (agent-driven-interactions/04):
 * die Fragen der Umgebung des Fensters, der Gast einer Frage (Öffnen, Fläche,
 * Schließen) und die Aktionen des Nutzers. Die Antwort baut der Hauptprozess
 * aus der lokalen Auswahl; die Oberfläche schickt nur Aktion, gezeigte Fassung
 * und die `eventId`, die sie einmal je Aktion erzeugt.
 */
import * as v from 'valibot'
import { sessionIdSchema } from '../brands'
import { browserReasonSchema } from '../browser'
import { FRAME_ACTIONS, type SentAnswer } from '../interactions/custom-page'
import type { FrameItem } from '../interactions/frame'
import { counterSchema, eventIdSchema, interactionIdSchema, localIdSchema } from '../interactions/ids'
import { INTERACTION_STATES } from '../interactions/interaction'
import { INTERACTION_REASONS } from '../interactions/reasons'
import { event, message, none, request, schemaOf } from './define'

const text = (max: number) => v.pipe(v.string(), v.maxLength(max))

const sent = schemaOf<SentAnswer>()(
  v.object({
    kind: v.picklist(['answer', 'declined', 'custom_answer']),
    optionId: v.exactOptional(localIdSchema),
    text: v.exactOptional(text(2_000)),
    delivery: v.picklist(['stored', 'delivered'])
  })
)

const item = schemaOf<FrameItem>()(
  v.object({
    interactionId: text(64),
    version: counterSchema,
    title: v.exactOptional(text(200)),
    sessionId: sessionIdSchema,
    state: v.picklist(INTERACTION_STATES),
    question: v.object({
      id: localIdSchema,
      text: v.exactOptional(text(2_000)),
      options: v.array(v.object({ id: localIdSchema, label: text(200) }))
    }),
    draft: v.exactOptional(localIdSchema),
    sent: v.exactOptional(sent)
  })
)

const refused = v.object({ reason: v.union([v.picklist(INTERACTION_REASONS), browserReasonSchema]) })
const target = v.object({ interactionId: interactionIdSchema })

/** Grenzen statt `finite`: Das Manifest kennt keine Aktion `finite`. */
const coordinate = v.pipe(v.number(), v.minValue(-100_000), v.maxValue(100_000))
const length = v.pipe(v.number(), v.minValue(0), v.maxValue(100_000))
const generation = v.pipe(v.number(), v.integer(), v.minValue(0))
const rect = v.object({ x: coordinate, y: coordinate, width: length, height: length })

export const interactions = {
  /** Die Fragen der Umgebung dieses Fensters im Rahmen, ohne geschlossene und abgelaufene. */
  items: request('interactions.items', { in: none, out: v.array(item), reads: true }),
  /** Öffnet den Gast der aktiven Fassung in diesem Fenster; ein Gast eines anderen Fensters endet. */
  open: request('interactions.open', {
    in: target,
    out: v.union([v.object({ tabId: text(64) }), refused]),
    reads: true
  }),
  /** Die Fläche des Gastes in CSS-Pixeln des Fensters; verborgen mit `shown: false`. */
  reportBounds: message('interactions.report-bounds', {
    in: v.union([
      v.object({ interactionId: interactionIdSchema, generation, rect }),
      v.object({ interactionId: interactionIdSchema, generation, shown: v.literal(false) })
    ]),
    reads: true
  }),
  /** Der Rahmen schließt: Der Gast endet, die lokale Auswahl bleibt. */
  close: message('interactions.close', { in: target, reads: true }),
  /** Senden, Ablehnen oder eigene Antwort für die gezeigte Fassung; dieselbe `eventId` sendet einmal. */
  send: request('interactions.send', {
    in: v.object({
      interactionId: interactionIdSchema,
      action: v.picklist(FRAME_ACTIONS),
      version: counterSchema,
      eventId: eventIdSchema,
      text: v.exactOptional(v.pipe(v.string(), v.minLength(1), v.maxLength(2_000), v.regex(/\S/)))
    }),
    out: v.union([item, refused])
  }),
  /** Eine Frage der Umgebung hat sich geändert: Auswahl, Antwort, Fassung oder Zustellung. */
  changed: event('interactions.changed', v.object({ environmentPath: text(4_096) }))
}
