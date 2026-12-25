/**
 * Schreibt einzelne Felder in die Frontmatter einer Release-Datei (Festlegung 9). Neu geschrieben wird nur der
 * Eintrag eines geänderten Schlüssels, als YAML-Dokument mit seinen Kommentaren; jedes andere Zeichen der Datei
 * bleibt, wie es ist (`yaml-write.ts`). Rein, ohne Dateizugriff und ohne Prüfung der Werte (`write.ts`).
 */
import {
  isCollection,
  isMap,
  isPair,
  isScalar,
  isSeq,
  parseDocument,
  visit,
  type Document,
  type YAMLMap,
  type YAMLSeq
} from 'yaml'
import { isRecord } from '../util/as-object'
import { rewriteYamlEntries, type EntryWriter } from '../yaml-write'

/** Ein Wert, wie er in der Datei steht: Text, oder eine Liste aus Texten und Einträgen. */
export type HeadValue = string | readonly (string | Readonly<Record<string, string | boolean>>)[]

/** Texte in doppelten Anführungszeichen, damit YAML Version und Daten nicht als Zahl oder Zeitpunkt liest. */
function quotedNode(document: Document, value: HeadValue | HeadValue[number]) {
  const node = document.createNode(value)
  visit(node, {
    Scalar: (key, scalar) => {
      if (key !== 'key' && typeof scalar.value === 'string') scalar.type = 'QUOTE_DOUBLE'
    }
  })
  return node
}

const plain = (node: unknown): unknown => (isSeq(node) || isMap(node) || isScalar(node) ? node.toJSON() : node)

const ENTRY_KEYS = ['epic', 'feature', 'ticket', 'title', 'done'] as const

/** Die bekannten Schlüssel eines Eintrags; ein Kriterium ohne Ticket und ohne `done` ist offen (Festlegung 10). */
const known = (entry: Record<string, unknown>): unknown[] => {
  const open = 'title' in entry && (entry['ticket'] ?? null) === null ? false : null
  return ENTRY_KEYS.map((key) => entry[key] ?? (key === 'done' ? open : null))
}

const sameEntry = (now: unknown, next: unknown): boolean =>
  isRecord(now) && isRecord(next) ? JSON.stringify(known(now)) === JSON.stringify(known(next)) : now === next

/** Setzt ein Kriterium an seiner Stelle um; Kommentare und fremde Schlüssel darin bleiben. */
function retarget(document: Document, node: YAMLMap, next: Readonly<Record<string, string | boolean>>): void {
  for (const key of ['ticket', 'done']) {
    const value = next[key]
    if (value === undefined) node.delete(key)
    else if (node.get(key) !== value) node.set(key, typeof value === 'string' ? quotedNode(document, value) : value)
  }
}

/** Unter diesem Text findet ein neuer Eintrag den gleichen alten; was nie gleich ist, hat keinen. */
function entryId(value: unknown): string | undefined {
  if (isRecord(value)) return JSON.stringify(known(value))
  return typeof value === 'string' ? value : undefined
}

/** Knoten, die `take` je Kennung der Reihe nach einmal herausgibt, ohne je Eintrag alle zu durchsuchen. */
function pool<T>(nodes: readonly T[], idOf: (node: T) => string | undefined): (id: string) => T | undefined {
  const free = new Map<string | undefined, T[]>()
  for (const node of nodes.toReversed()) {
    const id = idOf(node)
    const same = free.get(id)
    if (same) same.push(node)
    else free.set(id, [node])
  }
  return (id) => free.get(id)?.pop()
}

const titleOf = (node: unknown): string | undefined => {
  const title = isMap(node) ? plain(node.get('title')) : undefined
  return typeof title === 'string' ? title : undefined
}

/** Die Knoten der neuen Liste: gleiche Einträge behalten ihren Knoten samt Kommentaren, Kriterien auch nur mit gleichem Titel. */
function mergedItems(document: Document, seq: YAMLSeq, value: Exclude<HeadValue, string>): unknown[] {
  const takeSame = pool(seq.items, (node) => entryId(plain(node)))
  const kept = value.map((next) => takeSame(entryId(next)!))
  const used = new Set(kept)
  const takeTitled = pool(
    seq.items.filter((node) => !used.has(node)),
    titleOf
  )
  return value.map((next, at) => {
    if (kept[at] !== undefined) return kept[at]
    const titled = typeof next !== 'string' && typeof next['title'] === 'string' ? takeTitled(next['title']) : undefined
    if (!isMap(titled) || typeof next === 'string') return quotedNode(document, next)
    retarget(document, titled, next)
    return titled
  })
}

function setList(document: Document, key: string, value: Exclude<HeadValue, string>): void {
  const now: unknown = document.get(key, true)
  if (!isSeq(now)) {
    document.set(key, quotedNode(document, value))
    return
  }
  if (now.items.length === 0) now.flow = false
  now.items = mergedItems(document, now, value)
}

function setText(document: Document, key: string, value: string): void {
  const now: unknown = document.get(key, true)
  if (!isScalar(now)) {
    document.set(key, quotedNode(document, value))
    return
  }
  now.value = value
  if (now.type !== 'QUOTE_SINGLE') now.type = 'QUOTE_DOUBLE'
}

/** Ein leerer Wert und ein fehlender Schlüssel. */
const isEmpty = (now: unknown): boolean => (now ?? '') === '' || (Array.isArray(now) && now.length === 0)

/** Steht `value` schon da? Ein leerer Wert und ein fehlender Schlüssel sind gleich, außer mit `explicit`. */
function isSet(now: unknown, value: HeadValue, explicit: boolean): boolean {
  if (value.length === 0 && !explicit) return isEmpty(now)
  if (typeof value === 'string') return now === value
  return Array.isArray(now) && now.length === value.length && value.every((next, at) => sameEntry(now[at], next))
}

/** Wie der Abschnitt seine Liste einrückt, damit ihre Zeilen beim Schreiben an ihrer Stelle bleiben. */
function indentOf(section: string): { indentSeq: boolean; indent: number } {
  const dash = /^( *)- /m.exec(section)?.[1]?.length
  return { indentSeq: dash !== 0, indent: Math.max(2, dash ?? 2) }
}

/** So viel darf das Neuschreiben der Einträge einer Datei kosten; 1 sind gemessen rund 100 ms. */
const MAX_COST = 1
/** Bis zu dieser Tiefe wächst ein Eintrag beim Einrücken kaum; Release-Dateien sind höchstens vier Ebenen tief. */
const FREE_DEPTH = 8

function sizeOf(document: Document): { nodes: number; depth: number } {
  let level: unknown[] = [document.contents]
  let nodes = 0
  let depth = 0
  for (; level.length; depth++) {
    nodes += level.length
    level = level.flatMap((node) => (isPair(node) ? [node.key, node.value] : isCollection(node) ? node.items : []))
  }
  return { nodes, depth }
}

/**
 * Was `toString` kostet: `yaml` rückt jede Zeile um ihre ganze Tiefe ein und sucht in gefaltetem Text je Zeile aus
 * Leerzeichen bis zum Ende.
 */
function costOf(document: Document, section: string, indent: number): number {
  const { nodes, depth } = sizeOf(document)
  const lines = section.split('\n')
  const blank = lines.filter((line) => line !== '' && line.trim() === '').length
  const grown = lines.length > 1 ? (nodes + lines.length) * Math.max(0, depth - FREE_DEPTH) * indent : 0
  return grown / 2_000_000 + (section.length * blank) / 200_000_000
}

/** Der Eintrag `key: wert` neu, in `{…}` als Teil davon; `undefined`, wenn es mehr kostete, als `spend` hergibt. */
function editedEntry(
  old: string,
  key: string,
  value: HeadValue,
  flow: boolean,
  spend: (cost: number) => boolean
): string | undefined {
  const section = flow ? `{${old}}` : old
  // Doppelte Schlüssel hat der Leser schon abgelehnt; `yaml` sucht sie je Schlüssel in allen vorigen.
  const document = parseDocument(section, { uniqueKeys: false, resolveKnownTags: false, prettyErrors: false })
  const style = indentOf(section)
  if (!spend(costOf(document, section, style.indent))) return undefined
  if (typeof value === 'string') setText(document, key, value)
  else setList(document, key, value)
  // `[]` rückt ein, auch wenn die Liste es nicht tat: Hinter einem Kommentar steht es auf einer eigenen Zeile.
  const text = document
    .toString({ lineWidth: 0, flowCollectionPadding: !flow, ...style, ...(!value.length && { indentSeq: true }) })
    .replace(/\n$/, '')
  return flow ? text.slice(1, -1) : text
}

/** Ein geändertes Feld der Frontmatter. */
export interface HeadChange {
  readonly key: string
  readonly value: HeadValue
  /** Auch ein leerer Wert soll dastehen, statt dass der Schlüssel fehlt. */
  readonly explicit?: boolean
}

/** Die Änderungen, deren Wert in `data` noch nicht steht. */
export const pendingChanges = (data: Record<string, unknown>, changes: readonly HeadChange[]): HeadChange[] =>
  changes.filter(({ key, value, explicit = false }) => !isSet(data[key], value, explicit))

/**
 * Der Text der Datei mit den Änderungen im Kopf `head`; ein Schlüssel, den es noch nicht gibt, kommt ans Ende.
 * `undefined`, wenn ein geänderter Eintrag so viel Fremdes enthält, dass ihn neu zu schreiben den Prozess aufhielte,
 * oder etwas verloren ginge.
 */
export function withHeadValues(
  source: string,
  head: Parameters<typeof rewriteYamlEntries>[1],
  changes: readonly HeadChange[]
): string | undefined {
  let left = MAX_COST
  const spend = (cost: number): boolean => (left -= cost) >= 0
  const writers = changes.map(({ key, value }): [string, EntryWriter] => [
    key,
    (old = '', flow) => editedEntry(old, key, value, flow, spend)
  ])
  try {
    return rewriteYamlEntries(source, head, new Map(writers))
  } catch {
    // Zu tief verschachtelt für den Aufrufstapel.
    return undefined
  }
}
