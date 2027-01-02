/**
 * Was der Nutzer am Handy sah, als er „Meine Ansicht“ an eine Nachricht hängte (remote-control/291): Seite, geöffneter
 * Eintrag, Filter und Zeitpunkt. Wie ein Eintrag aus Minimap (`minimap-item.ts`) nur ein Verweis, keine Abschrift.
 */
import * as v from 'valibot'
import { prStages } from '../pull-requests'

const line = (limit: number) => v.pipe(v.string(), v.nonEmpty(), v.maxLength(limit))
const word = line(40)

/** `session`, `mindmap`, `pull` und die übrigen Einzelseiten nennen ihren Eintrag in `item`. */
export const viewPages = [
  ...['home', 'backlog', 'feature', 'pull', 'chats', 'session', 'mindmap', 'inbox', 'conversation'],
  ...['reports', 'report', 'ticket', 'agents', 'agent', 'checks', 'settings']
] as const
const viewItemKinds = [
  ...['session', 'pull-request', 'ticket', 'feature', 'epic', 'conversation', 'report', 'agent']
] as const

const viewItem = v.strictObject({
  kind: v.picklist(viewItemKinds),
  /** Fehlt, wenn der Eintrag in einem anderen Projekt liegt oder nicht mehr da ist. */
  id: v.exactOptional(line(1000)),
  title: line(300),
  /** Nur am Pull Request. */
  number: v.exactOptional(v.pipe(v.number(), v.safeInteger(), v.minValue(0))),
  branch: v.exactOptional(line(300))
})

/** Die Stelle, ohne Projekt und Zeit. */
const place = {
  page: v.picklist(viewPages),
  /** Der Reiter darin. */
  tab: v.exactOptional(word),
  item: v.exactOptional(viewItem),
  /** Wonach die Liste gefiltert, gruppiert und sortiert war. */
  filter: v.exactOptional(
    v.strictObject({
      features: v.exactOptional(v.literal(true)),
      waiting: v.exactOptional(v.literal(true)),
      stage: v.exactOptional(v.picklist([...prStages, 'done']))
    })
  ),
  group: v.exactOptional(word),
  sort: v.exactOptional(word)
}
export const viewPlace = v.strictObject(place)
export type ViewPlace = v.InferOutput<typeof viewPlace>

/** Wie das Handy sie schickt. Titel und Kennungen sind Angaben: Der Rechner liest das Projekt und die Session neu. */
export const phoneView = v.strictObject({
  ...place,
  /** Wie es am Eingabefeld steht. */
  title: line(400),
  /** Wozu der Eintrag oder die Liste gehört; ohne `id` ist es unter mehreren gleich benannten nicht sicher. */
  project: v.exactOptional(v.strictObject({ id: v.exactOptional(line(200)), name: line(300) })),
  /** ms seit 1970, beim Anhängen. */
  at: v.pipe(v.number(), v.safeInteger(), v.minValue(0), v.maxValue(8_640_000_000_000_000))
})
export type PhoneView = v.InferOutput<typeof phoneView>

/** Wie der Agent sie bekommt. */
export const minimapView = v.strictObject({
  kind: v.literal('minimap-view'),
  device: v.literal('phone'),
  title: line(400),
  ...place,
  seenAt: v.pipe(v.string(), v.isoTimestamp()),
  /** Der Ordner des eigenen Projekts; bei einem anderen nur dessen Name. */
  project: v.exactOptional(line(4096)),
  otherProject: v.exactOptional(line(300))
})
export type MinimapView = v.InferOutput<typeof minimapView>
