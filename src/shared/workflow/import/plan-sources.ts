/**
 * Was je Quelldatei feststeht, bevor der Plan Epics, Features und Tickets
 * bildet (`plan.ts`): Stufe, Elternteil und, wo er schon feststeht, der Ausgang.
 * Eine schon importierte Datei behält ihre Stufe für die Hierarchie (ihre
 * Kinder finden über sie Feature und Epic), entsteht aber nicht noch einmal.
 */
import { nameIndex, nameKey, parentLink, type ParentLink } from './links'
import type { ImportMapping } from './mapping'
import { typeTarget } from './mapping'
import type { ImportOutcome, PlannedSource } from './plan-model'
import { fieldValue, originFields, type ImportEntry } from './source'

export type Level = 'epic' | 'feature' | 'ticket'

export class Sources {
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
      if (level !== 'skip') this.level.set(entry, level)
      if (importedFrom.has(entry.path)) this.outcome.set(entry, 'already-imported')
      else if (level === 'skip') this.outcome.set(entry, 'skipped')
      else {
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

  /** Schon importiert: Die Datei entsteht nicht noch einmal. */
  imported(entry: ImportEntry): boolean {
    return this.outcome.get(entry) === 'already-imported'
  }

  /** Die Dateien einer Stufe; ohne `withImported` nur die, die neu entstehen. */
  ofLevel(level: Level, withImported = false): ImportEntry[] {
    return this.entries.filter((entry) => this.level.get(entry) === level && (withImported || !this.imported(entry)))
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
