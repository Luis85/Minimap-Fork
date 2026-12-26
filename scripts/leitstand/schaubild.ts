/**
 * Das Schaubild „Soll und Ist“: Schichten mit Bausteinen, jeder so weit gefüllt, wie seine Tickets gebaut sind. Aufbau und
 * Sätze schreibt der Delivery Manager unter `architecture` in `lauf.json`; welche Tickets gebaut sind, trägt nur `zaehlen` ein.
 * Die Seite rechnet allein aus dieser Datei, darum ergibt derselbe Stand immer dasselbe Bild. Ohne Node.
 */
import { asObject } from '../../src/shared/util/as-object.ts'
import { splitBlockerId } from '../../src/shared/workflow/markdown.ts'
import { TEXT } from './beschriftung.ts'
import type { Run } from './schema.ts'
import { byText } from './zahlen.ts'

type Layer = NonNullable<Run['architecture']>['layers'][number]
type Part = Layer['parts'][number]

/** Ein Ticket des Vorhabens, wie `zaehlen` es auf dem Stand-Branch fand. */
export interface Planned {
  /** `kasse/04`, bei doppelter Nummer `kasse/04-bon-drucken`. */
  id: string
  title: string
  built: boolean
}

const areaOf = (id: string): string => splitBlockerId(id).feature ?? ''
const numberOf = (id: string): number => Number.parseInt(splitBlockerId(id).number, 10)
/** Nach Bereich, dann nach Nummer: `kasse/9` vor `kasse/10`. */
const inOrder = (a: Planned, b: Planned): number =>
  byText(areaOf(a.id), areaOf(b.id)) || numberOf(a.id) - numberOf(b.id) || byText(a.id, b.id)

const RANGE = /^(.+)\/(\d+)\.\.(\d+)$/u
const REST = /^(.+)\/\*$/u

/** Was ein Eintrag nennt: ein Ticket (`kasse/04`) oder alle einer Spanne (`kasse/04..09`), soweit es sie im Vorhaben gibt. */
function namedBy(entry: string, planned: readonly Planned[]): Planned[] {
  const [, area = '', from, to] = RANGE.exec(entry) ?? []
  if (area)
    return planned.filter(({ id }) => {
      const number = numberOf(id)
      return areaOf(id) === area && number >= Number(from) && number <= Number(to)
    })
  const feature = areaOf(entry)
  const exact = planned.filter(({ id }) => id === entry)
  return exact.length ? exact : planned.filter(({ id }) => areaOf(id) === feature && id === shortId(entry))
}
/** `kasse/4` und `kasse/04-bon` meinen `kasse/04`. */
const shortId = (entry: string): string => `${areaOf(entry)}/${String(numberOf(entry)).padStart(2, '0')}`

interface Sorted {
  /** Die Tickets je Baustein, in der Reihenfolge der Datei. */
  tickets: ReadonlyMap<Part, Planned[]>
  /** Tickets des Vorhabens, die in keinem Baustein stehen. */
  missing: string[]
  /** Tickets, die mehrere Bausteine nennen; sie zählen beim ersten. */
  repeated: string[]
  /** Einträge, zu denen es im Vorhaben kein Ticket gibt. */
  unknown: string[]
}

/** Ordnet jedes Ticket genau einem Baustein zu. `bereich/*` nimmt, was kein anderer Baustein aus dem Bereich nennt. */
function sortTickets(parts: readonly Part[], planned: readonly Planned[]): Sorted {
  const owner = new Map<string, Part>()
  const [repeated, unknown] = [new Set<string>(), new Set<string>()]
  const claim = (part: Part, { id }: Planned): void => {
    const held = owner.get(id)
    if (held && held !== part) repeated.add(id)
    if (!held) owner.set(id, part)
  }
  const entries = parts.flatMap((part) => (part.tickets ?? []).map((entry) => ({ part, entry })))
  for (const { part, entry } of entries) {
    if (REST.test(entry)) continue
    const found = namedBy(entry, planned)
    if (!found.length) unknown.add(entry)
    for (const one of found) claim(part, one)
  }
  for (const { part, entry } of entries) {
    const area = REST.exec(entry)?.[1]
    if (area === undefined) continue
    const all = planned.filter(({ id }) => areaOf(id) === area)
    if (!all.length) unknown.add(entry)
    for (const { id } of all) if (!owner.has(id)) owner.set(id, part)
  }
  const sorted = planned.toSorted(inOrder)
  return {
    tickets: new Map(parts.map((part) => [part, sorted.filter(({ id }) => owner.get(id) === part)])),
    missing: sorted.filter(({ id }) => !owner.has(id)).map(({ id }) => id),
    repeated: [...repeated].toSorted(byText),
    unknown: [...unknown].toSorted(byText)
  }
}

/** Trägt an jedem Baustein ein, welche Tickets er hat und welche gebaut sind, und nennt, was nicht aufgeht. */
export function enterArchitecture({ raw, run }: { raw: object; run: Run }, planned: readonly Planned[]): string[] {
  const { architecture } = run
  if (!architecture) return []
  const { tickets, missing, repeated, unknown } = sortTickets(
    architecture.layers.flatMap(({ parts }) => parts),
    planned
  )
  const layers = listAt(asObject(asObject(raw)['architecture']), 'layers')
  for (const [at, { parts }] of architecture.layers.entries())
    for (const [place, part] of parts.entries()) {
      const target = asObject(listAt(asObject(layers[at]), 'parts')[place])
      if (part.tickets?.length) target['counted'] = tickets.get(part) ?? []
      else delete target['counted']
    }
  const counted = [...tickets.values()].flat()
  const { counting } = TEXT.architecture
  const about = (what: string, ids: readonly string[]): string[] => (ids.length ? [`  ${what}: ${ids.join(', ')}`] : [])
  return [
    counting.done(counted.filter(({ built }) => built).length, counted.length),
    ...about(counting.missing, missing),
    ...about(counting.repeated, repeated),
    ...about(counting.unknown, unknown)
  ]
}
const listAt = (holder: Record<string, unknown>, key: string): unknown[] =>
  Array.isArray(holder[key]) ? holder[key] : []

/** Wie viele der Tickets gebaut sind; ohne Tickets gibt es nichts zu füllen. */
const tallyOf = (tickets: readonly Planned[]) => ({
  total: tickets.length,
  built: tickets.filter(({ built }) => built).length
})

const partView = ({ title, target, actual, tickets, counted }: Part) => ({
  title,
  target: target ?? '',
  actual: actual ?? '',
  /** Ein Baustein ohne Tickets gehört nicht zum Umbau und bleibt ohne Farbe. */
  isPlanned: !!tickets?.length,
  ...tallyOf(counted),
  tickets: counted
})

/** Das Schaubild für Seite, PDF und Text; `undefined`, wenn das Vorhaben keines führt. */
export function architectureView({ architecture }: Run) {
  if (!architecture?.layers.length) return undefined
  const layers = architecture.layers.map(({ title, note, leadsTo, parts }) => ({
    title,
    note: note ?? '',
    leadsTo: leadsTo ?? '',
    parts: parts.map(partView)
  }))
  const all = architecture.layers.flatMap(({ parts }) => parts.flatMap(({ counted }) => counted))
  return { title: architecture.title ?? '', intro: architecture.intro ?? '', layers, ...tallyOf(all) }
}
export type ArchitectureView = NonNullable<ReturnType<typeof architectureView>>

/** Jeder Satz, den jemand von Hand schrieb, mit dem Namen seines Bausteins. */
export const architectureSentences = ({ architecture }: Run): [string, (string | null | undefined)[]][] =>
  architecture
    ? [
        [
          TEXT.architecture.name,
          [architecture.intro, ...architecture.layers.flatMap((one) => [one.note, one.leadsTo])]
        ],
        ...architecture.layers.flatMap(({ parts }) =>
          parts.map((one): [string, (string | null | undefined)[]] => [
            `${TEXT.architecture.name}, ${one.title}`,
            [one.target, one.actual]
          ])
        )
      ]
    : []

/** Ob das Bild andere Zahlen zeigt als der Fortschritt daneben: Dann hat nach einer Änderung niemand gezählt. */
export const architectureGap = (
  view: ArchitectureView | undefined,
  progress: { total: number; built: number }
): string[] =>
  view && (view.total !== progress.total || view.built !== progress.built)
    ? [TEXT.architecture.differs(view.built, view.total, progress.built, progress.total)]
    : []
