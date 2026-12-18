/**
 * Der Plan eines Imports fremder Anforderungen (Spec anforderungen-importieren,
 * Entscheidungen 2 bis 7 und 10): aus den Quelldateien und der Zuordnung die
 * Epics, Features und Tickets, die entstehen würden, ohne zu schreiben. Jede
 * Datei bekommt genau einen Ausgang (`ImportOutcome`); die Zähler zählen die
 * Ausgänge, ihre Summe ist die Zahl der Dateien. Nichts fällt still weg.
 */
import * as v from 'valibot'
import type { Refused } from '../../file-problem'
import { compareText } from '../../util/compare'
import { newEpicId } from '../epics'
import type { TriageStatus, WorkflowEpic } from '../model'
import { folderSlug } from '../new-markdown'
import { epicAbove, ticketPlace } from './hierarchy'
import { nameIndex, nameKey, parentLink, type ParentLink } from './links'
import { importMappingSchema, statusTarget, typeTarget, type ImportMapping, type ImportTicketType } from './mapping'
import {
  fieldValue,
  importPath,
  originFields,
  readImportEntries,
  type ImportEntry,
  type ImportOriginField,
  type ImportSourceFile
} from './source'

/**
 * Was mit einer Datei geschieht, in dieser Reihenfolge geprüft:
 * `already-imported` (Pfad steht schon in `imported_from`), `skipped` (ohne Typ
 * oder Typ „Nicht importieren“), `duplicate-name` (ein zweiter Eintrag trägt
 * denselben Namen), `parent-not-found` (Elternfeld ohne eindeutiges Ziel),
 * sonst die Stufe; ein Ticket ohne Feature ist `without-feature`. Die Ausgänge
 * `duplicate-name` und `parent-not-found` werden trotzdem importiert (ein
 * Ticket dann ins Feature „Ohne Feature“), sie zählen nur in ihrer eigenen Zeile.
 */
export const importOutcomes = [
  'epic',
  'feature',
  'ticket',
  'without-feature',
  'parent-not-found',
  'duplicate-name',
  'skipped',
  'already-imported'
] as const
export type ImportOutcome = (typeof importOutcomes)[number]

export interface PlannedEpic {
  id: string
  title: string
  description: string
  /** `false`: Ein vorhandenes Epic mit gleicher ID oder gleichem Titel wird wiederverwendet. */
  isNew: boolean
  /** Die Quelldateien dieses Epics, leer bei einem vorhandenen ohne Quelle im Import. */
  sourcePaths: string[]
}

interface PlannedSource {
  /** Relativ zur Quelle; geht als `imported_from` in die Datei. */
  sourcePath: string
  /** Der Text der Quelle ohne Frontmatter. */
  body: string
  /** Die übrige Frontmatter für `## Herkunft`, ohne Titel und Beschreibung. */
  origin: ImportOriginField[]
}

export interface PlannedTicket extends PlannedSource {
  /** `01`, `02` … je Feature. */
  number: string
  title: string
  description: string
  ticketType: ImportTicketType
  status: TriageStatus
  /** Aus dem ersten Feld in `fields.sourceId` mit Wert. */
  sourceId?: string | undefined
  /** Nummer des obersten Ticket-Vorfahren im selben Feature (vierte Stufe): „Teil von #NN“. */
  partOf?: string | undefined
}

export interface PlannedFeature extends Partial<PlannedSource> {
  /** Ordnername unter dem Basisordner, neu und eindeutig. */
  folder: string
  title: string
  description: string
  /** ID des Epics, ohne: unter „Weitere Features“. */
  epic?: string | undefined
  /** Der Status fällt auf `wontfix`. */
  sunset: boolean
  tickets: PlannedTicket[]
}

export interface ImportPlan {
  epics: PlannedEpic[]
  /** In der Reihenfolge der Quellpfade; das Feature „Ohne Feature“ (ohne `sourcePath`) zuletzt. */
  features: PlannedFeature[]
  counts: Record<ImportOutcome, number>
  /** Je Datei, nach Pfad: Hier stehen die Listen zu jedem Zähler. */
  outcomes: { path: string; outcome: ImportOutcome }[]
}

/** Was im Basisordner und in der Workflow-Konfiguration schon steht. */
export interface ImportExisting {
  featureFolders: readonly string[]
  epics: readonly Pick<WorkflowEpic, 'id' | 'title'>[]
  /** Die Werte von `imported_from` in vorhandenen Dateien. */
  importedFrom: readonly string[]
}

export interface ImportPlanInput {
  files: readonly ImportSourceFile[]
  mapping: ImportMapping
  existing: ImportExisting
  /** Texte aus dem Katalog: der Titel des Features für Tickets ohne Feature. */
  labels: { withoutFeature: string }
}

/** `no-files`: Die Quelle hat keine Datei. `invalid-mapping`: Die Zuordnung besteht das Schema nicht. */
export type ImportPlanReason = 'no-files' | 'invalid-mapping'
export type PlannedImport = ImportPlan | Refused<ImportPlanReason>

const MAX_FOLDER = 40

/** Ein Ordnername, der noch frei ist, mit `-2`, `-3` … dahinter; trägt ihn in `used` ein. */
function freeFolder(title: string, used: Set<string>): string {
  const base = folderSlug(title, MAX_FOLDER) || 'feature'
  let folder = base
  for (let suffix = 2; used.has(folder); suffix++) {
    const end = `-${suffix}`
    folder = `${base.slice(0, MAX_FOLDER - end.length).replace(/-+$/, '')}${end}`
  }
  used.add(folder)
  return folder
}

/** Ein Wert von `order` als Zahl, sonst `undefined`. */
function orderOf(text: string): number | undefined {
  const number = text ? Number(text) : Number.NaN
  return Number.isFinite(number) ? number : undefined
}

type Level = 'epic' | 'feature' | 'ticket'

/** Alles, was je Datei feststeht, bevor Epics, Features und Tickets entstehen. */
class Sources {
  readonly level = new Map<ImportEntry, Level>()
  readonly outcome = new Map<ImportEntry, ImportOutcome>()
  readonly link = new Map<ImportEntry, ParentLink>()
  readonly entries: readonly ImportEntry[]
  readonly mapping: ImportMapping

  constructor(entries: readonly ImportEntry[], mapping: ImportMapping, importedFrom: ReadonlySet<string>) {
    this.entries = entries
    this.mapping = mapping
    const index = nameIndex(entries)
    for (const entry of entries) {
      const type = fieldValue(entry, mapping.fields.type)
      const { level } = typeTarget(mapping, type)
      const link = parentLink(fieldValue(entry, mapping.fields.parent), index)
      this.link.set(entry, link)
      if (importedFrom.has(entry.path)) this.outcome.set(entry, 'already-imported')
      else if (level === 'skip') this.outcome.set(entry, 'skipped')
      else {
        this.level.set(entry, level)
        const duplicate = (index.get(nameKey(entry.name))?.length ?? 0) > 1
        const lost = level !== 'epic' && (link.kind === 'missing' || link.kind === 'ambiguous')
        if (duplicate) this.outcome.set(entry, 'duplicate-name')
        else if (lost) this.outcome.set(entry, 'parent-not-found')
      }
    }
  }

  parentOf = (entry: ImportEntry): ImportEntry | undefined => {
    const link = this.link.get(entry)
    return link?.kind === 'found' ? link.entry : undefined
  }

  levelOf = (entry: ImportEntry): Level | undefined => this.level.get(entry)

  ofLevel(level: Level): ImportEntry[] {
    return this.entries.filter((entry) => this.level.get(entry) === level)
  }

  /** Setzt den Ausgang nach der Stufe, wenn noch keiner feststeht. */
  settle(entry: ImportEntry, outcome: ImportOutcome): void {
    if (!this.outcome.has(entry)) this.outcome.set(entry, outcome)
  }

  text(entry: ImportEntry, key: string): string {
    return fieldValue(entry, key)
  }

  title(entry: ImportEntry): string {
    return this.text(entry, this.mapping.fields.title).replace(/\s+/g, ' ') || entry.name
  }

  source(entry: ImportEntry): PlannedSource {
    const { title, description } = this.mapping.fields
    return { sourcePath: entry.path, body: entry.body, origin: originFields(entry, [title, description]) }
  }
}

/** Die Epics: wiederverwendet bei gleicher ID oder gleichem Titel, sonst mit neuer ID. */
function planEpics(
  sources: Sources,
  existing: ImportExisting
): { epics: PlannedEpic[]; idOf: Map<ImportEntry, string> } {
  const epics: PlannedEpic[] = []
  const idOf = new Map<ImportEntry, string>()
  const known = existing.epics.map(({ id, title }) => ({ id, title }))
  for (const entry of sources.ofLevel('epic')) {
    sources.settle(entry, 'epic')
    const title = sources.title(entry)
    const slug = folderSlug(title, MAX_FOLDER) || 'epic'
    const same = known.find((one) => one.id === slug || nameKey(one.title) === nameKey(title))
    let epic = epics.find((one) => one.id === same?.id)
    if (!epic) {
      epic = same
        ? { id: same.id, title: same.title, description: '', isNew: false, sourcePaths: [] }
        : {
            id: newEpicId(
              title,
              known.map(({ id }) => id)
            ),
            title,
            description: sources.text(entry, sources.mapping.fields.description),
            isNew: true,
            sourcePaths: []
          }
      if (!same) known.push({ id: epic.id, title })
      epics.push(epic)
    }
    epic.sourcePaths.push(entry.path)
    idOf.set(entry, epic.id)
  }
  return { epics, idOf }
}

function numbered(tickets: readonly { entry: ImportEntry; ticket: Omit<PlannedTicket, 'number'> }[], sources: Sources) {
  const sorted = tickets
    .map((one) => ({ ...one, order: orderOf(sources.text(one.entry, sources.mapping.fields.order)) }))
    .sort(
      (a, b) =>
        (a.order ?? Infinity) - (b.order ?? Infinity) ||
        compareText(a.ticket.title.toLowerCase(), b.ticket.title.toLowerCase()) ||
        compareText(a.entry.path, b.entry.path)
    )
  return sorted.map((one, index) => ({ ...one, number: String(index + 1).padStart(2, '0') }))
}

/** Rechnet den Plan, ohne zu schreiben. Ein Ergebnis mit `reason`, nie eine Ausnahme. */
export function planImport(input: ImportPlanInput): PlannedImport {
  // Weiter mit der geprüften Zuordnung: Feldnamen ohne Leerraum außen.
  const checked = v.safeParse(importMappingSchema, input.mapping)
  if (!checked.success) return { reason: 'invalid-mapping' }
  if (!input.files.length) return { reason: 'no-files' }
  const sources = new Sources(
    readImportEntries(input.files),
    checked.output,
    new Set(input.existing.importedFrom.map(importPath))
  )
  const { epics, idOf } = planEpics(sources, input.existing)
  const used = new Set(input.existing.featureFolders.map((folder) => folder.toLowerCase()))
  const featureOf = new Map<ImportEntry, PlannedFeature>()
  const features = sources.ofLevel('feature').map((entry): PlannedFeature => {
    sources.settle(entry, 'feature')
    const epicEntry = epicAbove(entry, sources.parentOf, sources.levelOf)
    const title = sources.title(entry)
    const feature: PlannedFeature = {
      folder: freeFolder(title, used),
      title,
      description: sources.text(entry, sources.mapping.fields.description),
      epic: epicEntry ? idOf.get(epicEntry) : undefined,
      sunset: statusTarget(sources.mapping, sources.text(entry, sources.mapping.fields.status)) === 'wontfix',
      ...sources.source(entry),
      tickets: []
    }
    featureOf.set(entry, feature)
    return feature
  })
  const withoutFeature: PlannedFeature = {
    folder: '',
    title: input.labels.withoutFeature,
    description: '',
    sunset: false,
    tickets: []
  }
  placeTickets(sources, featureOf, withoutFeature)
  if (withoutFeature.tickets.length) {
    withoutFeature.folder = freeFolder(withoutFeature.title, used)
    features.push(withoutFeature)
  }
  const outcomes = sources.entries.map((entry) => ({
    path: entry.path,
    outcome: sources.outcome.get(entry) ?? 'skipped'
  }))
  const counts: Record<ImportOutcome, number> = {
    epic: 0,
    feature: 0,
    ticket: 0,
    'without-feature': 0,
    'parent-not-found': 0,
    'duplicate-name': 0,
    skipped: 0,
    'already-imported': 0
  }
  for (const { outcome } of outcomes) counts[outcome]++
  return { epics, features, counts, outcomes }
}

/** Verteilt die Tickets auf ihre Features und nummeriert sie je Feature. */
function placeTickets(
  sources: Sources,
  featureOf: ReadonlyMap<ImportEntry, PlannedFeature>,
  rest: PlannedFeature
): void {
  const groups = new Map<PlannedFeature, { entry: ImportEntry; ticket: Omit<PlannedTicket, 'number'> }[]>()
  const topOf = new Map<ImportEntry, ImportEntry>()
  const { fields } = sources.mapping
  for (const entry of sources.ofLevel('ticket')) {
    const place = ticketPlace(entry, sources.parentOf, sources.levelOf)
    const feature = place.feature ? featureOf.get(place.feature) : undefined
    sources.settle(entry, feature ? 'ticket' : 'without-feature')
    if (place.topTicket) topOf.set(entry, place.topTicket)
    const type = sources.text(entry, fields.type)
    const sourceId = fields.sourceId.map((key) => sources.text(entry, key)).find(Boolean)
    const group = groups.get(feature ?? rest) ?? []
    group.push({
      entry,
      ticket: {
        title: sources.title(entry),
        description: sources.text(entry, fields.description),
        ticketType: typeTarget(sources.mapping, type).ticketType ?? 'task',
        status: statusTarget(sources.mapping, sources.text(entry, fields.status)),
        ...(sourceId ? { sourceId } : {}),
        ...sources.source(entry)
      }
    })
    groups.set(feature ?? rest, group)
  }
  const numberOf = new Map<ImportEntry, string>()
  const sorted = [...groups].map(([feature, group]) => {
    const tickets = numbered(group, sources)
    for (const { entry, number } of tickets) numberOf.set(entry, number)
    return { feature, tickets }
  })
  for (const { feature, tickets } of sorted) {
    feature.tickets = tickets.map(({ entry, ticket, number }) => {
      const top = topOf.get(entry)
      const partOf = top ? numberOf.get(top) : undefined
      return { number, ...ticket, ...(partOf ? { partOf } : {}) }
    })
  }
}
