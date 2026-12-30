/**
 * Ein Check aus einem Formular (checks/21): Der Mensch füllt am Handy Felder aus, die Datei schreibt Minimap. Was das
 * Formular nicht kennt, etwa Zeitgrenze, Quelldateien und Kommentare, bleibt in der Datei stehen. Rein.
 */
import { Document, isMap, parseDocument } from 'yaml'
import type { CheckFields } from '../pr-checks'
import { ONE_OF } from './definitions'

/** Der neue Text der Datei; `undefined`, wenn sich der alte nicht als Definition lesen lässt. `text` fehlt bei einem neuen Check. */
export function editedCheck(text: string | undefined, fields: CheckFields): string | undefined {
  const doc = text === undefined ? new Document({}) : parseDocument(text, { uniqueKeys: true })
  if (doc.errors.length || !isMap(doc.contents)) return undefined
  const write = (field: string, value: unknown) => (value === undefined ? doc.delete(field) : doc.set(field, value))
  const { title, does, category, labels, required } = fields
  write('title', title)
  if (does) {
    for (const other of ONE_OF) if (other !== does.kind) doc.delete(other)
    // Beide warten nicht auf ein Programm; `on` kennt ein Check, der woanders läuft, auch nicht.
    if (does.kind !== 'command') doc.delete('timeout')
    write(does.kind, does.value)
  }
  write('category', category)
  write('labels', labels.length ? labels : undefined)
  write('required', required || undefined)
  return doc.toString({ lineWidth: 0 })
}

/** Dieselbe Datei mit diesen Quelldateien (checks/22); ohne eine fällt das Feld weg. */
export function withCovers(text: string, covers: readonly string[]): string | undefined {
  const doc = parseDocument(text, { uniqueKeys: true })
  if (doc.errors.length || !isMap(doc.contents)) return undefined
  if (covers.length) doc.set('covers', covers)
  else doc.delete('covers')
  return doc.toString({ lineWidth: 0 })
}

const UMLAUTS: Readonly<Record<string, string>> = { ä: 'ae', ö: 'oe', ü: 'ue', ß: 'ss' }
/** Der Dateiname zu einem Titel, den noch keiner trägt. */
export function checkNameOf(title: string, taken: ReadonlySet<string>): string {
  const plain = title.toLowerCase().replace(/[äöüß]/g, (letter) => UMLAUTS[letter]!)
  const words = plain.normalize('NFKD').replace(/\p{M}/gu, '')
  const name =
    words
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-/, '')
      .slice(0, 58)
      .replace(/-$/, '') || 'check'
  for (let count = 1; ; count++) {
    const next = count === 1 ? name : `${name}-${count}`
    if (!taken.has(next)) return next
  }
}
