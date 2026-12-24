/**
 * Die Labels der Pull Requests: was `.minimap/pr-labels.json` definiert, und „Fastlane“ (workflows/87), das einzige Label,
 * das Minimap selbst setzt, nur auf einen Klick. Ob ein Pull Request Vorrang hat, sagt allein `isFastlane`; seine Priorität
 * nennt `priorityOf`, und ob er abgenommen ist, `isDone` (workflows/86).
 */
import * as v from 'valibot'
import { labelName } from './pull-request-watch'

export const FASTLANE_LABEL = 'fastlane'

/** GitHub unterscheidet bei Labels keine Groß- und Kleinschreibung: `Fastlane` ist dasselbe Label. */
const isFastlaneLabel = (name: string): boolean => name.toLowerCase() === FASTLANE_LABEL

/** Trägt ein Pull Request mit diesen Labels die Fastlane? */
export const isFastlane = (labels: readonly string[]): boolean => labels.some(isFastlaneLabel)

/** Die Labels mit oder ohne Fastlane; die übrigen bleiben. */
export function withFastlane(labels: readonly string[], on: boolean): string[] {
  const others = labels.filter((name) => !isFastlaneLabel(name))
  return on ? [...others, FASTLANE_LABEL] : others
}

/** „Bereit zum Merge“ (Entscheidung 2 im Plan der Autopiloten). */
export const DONE_LABEL = 'done'
export const isDone = (labels: readonly string[]): boolean => labels.some((name) => name.toLowerCase() === DONE_LABEL)

/** Ohne Label steht ein Pull Request hinter `P3`. */
const NO_PRIORITY = 4

/** Die Priorität aus `P0` bis `P3` oder `priority:P0` bis `priority:P3`; bei mehreren zählt die höchste. Kleiner ist früher. */
export function priorityOf(labels: readonly string[]): number {
  const ranks = labels.map((name) => Number(/^(?:priority:)?p([0-3])$/i.exec(name)?.[1] ?? NO_PRIORITY))
  return Math.min(NO_PRIORITY, ...ranks)
}

/** Farbe und Beschreibung, wie GitHub sie annimmt; was fehlt oder nicht passt, fällt weg. */
const looks = v.object({
  color: v.fallback(v.optional(v.pipe(v.string(), v.regex(/^[0-9a-f]{6}$/i))), undefined),
  description: v.fallback(v.optional(v.pipe(v.string(), v.maxLength(100))), undefined)
})
export type LabelLooks = v.InferOutput<typeof looks>

const labels = v.pipe(v.string(), v.parseJson(), v.array(v.looseObject({ name: labelName })))

/** Die Namen der Labels aus `.minimap/pr-labels.json` (`sync-prs`); aus einer ungültigen Datei keine. */
export function projectLabels(text: string): string[] {
  const parsed = v.safeParse(labels, text)
  return parsed.success ? parsed.output.map(({ name }) => name) : []
}

/** Wie das Projekt das Label der Fastlane in `.minimap/pr-labels.json` definiert; ohne Eintrag leer. */
export function fastlaneLooks(text: string): LabelLooks {
  const parsed = v.safeParse(labels, text)
  const entry = parsed.success ? parsed.output.find(({ name }) => isFastlaneLabel(name)) : undefined
  return v.parse(looks, entry ?? {})
}
