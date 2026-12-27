/**
 * Trägt aus einem YAML-Kopf in seine neu geschriebene Fassung, was seine Werte nicht sagen: die Kommentare
 * (native-pull-requests/32) und die Schreibweise der Zahlen (native-pull-requests/37). Jeder Kommentar steht danach
 * wieder bei demselben Feld oder Listeneintrag, weg ist er nur mit ihm; `0042` bleibt `0042`. Für Schreiber, die den
 * Kopf aus seinen Werten neu aufbauen, Felder umbenennen oder Listen ordnen; wer nur Werte ersetzt, nimmt
 * `patchYamlHead`. App und Skripte nutzen diese eine Regel. Rein, ohne Node; die Skripte laden das Modul direkt, darum
 * importiert es im Lauf nur `yaml`, und den Leser gibt der Aufrufer mit.
 */
import { isCollection, isMap, isScalar, isSeq, Lexer, type Document, type YAMLMap } from 'yaml'

import { isNumericKeyName } from './yaml-head.ts'

interface ReadHead {
  document: Document
  data: unknown
  faulty: boolean
}

/** Ein Feld, das der Schreiber umbenennt oder verschiebt, als Weg aus Schlüsseln. */
export interface MovedField {
  from: readonly string[]
  /** Es gilt das erste Ziel, das es im neuen Kopf gibt. */
  to: readonly (readonly string[])[]
  /** Der Wert wurde zum Eintrag dieses Inhalts in der Liste am Ziel; Groß- und Kleinschreibung zählt nicht. */
  asItem?: boolean
}

interface RewrittenHead {
  /** Beide Köpfe mit Zeilenenden `\n` und dem Umbruch am Ende. */
  old: string
  next: string
  read: (yaml: string) => ReadHead | undefined
  moved?: readonly MovedField[]
  /** Bei umsortierter Liste der alte Platz jedes Eintrags, bei neuen Einträgen `-1`. */
  listOrder?: { field: string; from: readonly number[] }
  /** Bei PR-Akten bleibt auch die Schreibweise von Zahlen und ihrer Schlüssel erhalten. */
  preserveNumbers?: boolean
  /** Nennt den ersten Zahlenschlüssel, den der neue Kopf verschieben würde. */
  movedNumberKey?: (field: string) => void
}

/** Ein Feld oder Listeneintrag mit seiner Stelle im Text; der ganze Kopf ist einer ohne `parent`. */
interface Entry {
  /** Der wievielte im Text; der ganze Kopf ist `-1`. */
  index: number
  position: number
  /** Der Schlüssel; ein Listeneintrag hat keinen. */
  name: string | undefined
  data: unknown
  parent: Entry | undefined
  children: Entry[]
  /** Wo Schlüssel oder `-` steht, und in welcher Spalte; in `{…}` und `[…]` zählt keine. */
  from: number
  indent: number
  /** Wert von `start` bis vor `to`. */
  start: number
  to: number
  /** `flow`: in `{…}` oder `[…]`, `literal`: Text hinter `|` oder `>`. */
  kind: 'scalar' | 'literal' | 'block' | 'flow'
  /** Ist der Wert eine Zahl: wie sie im Text steht. */
  spelling: string | undefined
  /** Wo der Schlüssel endet und, ist er eine Zahl, wie er im Text steht. */
  key: { to: number; spelling: string | undefined } | undefined
}

/** Wo ein Kommentar bei seinem Eintrag steht: in Zeilen darüber, hinter ihm oder am Ende dessen, was er enthält. */
type Slot = 'above' | 'behind' | 'below'
interface Place {
  entry: Entry
  slot: Slot
}

interface Comment {
  at: number
  column: number
  text: string
  /** Mit den Leerzeichen davor, wenn er hinter etwas steht; sonst `undefined`. */
  behind: string | undefined
  /** Die Leerzeilen danach. */
  gap: string
}

const columnOf = (text: string, at: number): number => at - text.lastIndexOf('\n', at - 1) - 1

function commentAt(yaml: string, at: number, text: string): Comment {
  const before = yaml.slice(yaml.lastIndexOf('\n', at - 1) + 1, at)
  const space = /[ \t]*$/.exec(before)?.[0] ?? ''
  const gap = /^\n((?:[ \t]*\n)*)/.exec(yaml.slice(at + text.length))?.[1] ?? ''
  const behind = space.length < before.length ? (space || ' ') + text : undefined
  return { at, column: before.length, text, behind, gap: gap.replace(/[ \t]/g, '') }
}

/** Die Kommentare und die Stellen aller `-` vor Listeneinträgen, wie der Lexer von `yaml` sie sieht. */
function marksIn(yaml: string): { comments: Comment[]; dashes: number[] } {
  const comments: Comment[] = []
  const dashes: number[] = []
  let at = 0
  let before = ''
  for (const lexeme of new Lexer().lex(yaml)) {
    // Zeichen, die der Lexer dazugibt; nach `\x1f` folgt ein Text, der auch mit `#` beginnen darf.
    const added = ['\x02', '\x18', '\x1f'].includes(lexeme) && yaml[at] !== lexeme
    if (before !== '\x1f' && lexeme.startsWith('#')) comments.push(commentAt(yaml, at, lexeme))
    if (before !== '\x1f' && lexeme === '-') dashes.push(at)
    if (!added) at += lexeme.length
    before = lexeme
  }
  return { comments, dashes }
}

/**
 * Die Namen der Felder in `data`. Eine Sammlung als Schlüssel, wie in `{x}: 1`, heißt dort nach ihrem Text: Übrig
 * bleiben in derselben Reihenfolge genau diese Namen.
 */
function namesOf({ items }: YAMLMap, data: unknown): string[] {
  const names = items.map(({ key }) => (isCollection(key) ? undefined : String(isScalar(key) ? (key.value ?? '') : '')))
  const known = new Set(names)
  const left = Object.keys(data as object)
    .filter((name) => !known.has(name))
    .values()
  return names.map((name) => name ?? left.next().value ?? '')
}

const spellingOf = (node: unknown): string | undefined =>
  isScalar(node) && typeof node.value === 'number' ? node.source : undefined

function kindOf(value: unknown): Entry['kind'] {
  if (isCollection(value)) return value.flow || !value.items.length ? 'flow' : 'block'
  return isScalar(value) && /^BLOCK/.test(value.type ?? '') ? 'literal' : 'scalar'
}

/** Liest die Einträge eines Kopfs samt Stellen; `entries` nennt alle in der Reihenfolge im Text. */
class Outline {
  readonly entries: Entry[] = []
  readonly root: Entry
  readonly comments: readonly Comment[]
  private readonly dashes: readonly number[]
  private readonly preserveNumbers: boolean
  private dash = 0
  readonly text: string

  constructor(text: string, { document, data }: ReadHead, preserveNumbers: boolean) {
    const { comments, dashes } = marksIn(text)
    this.text = text
    this.comments = comments
    this.dashes = dashes
    this.preserveNumbers = preserveNumbers
    this.root = this.filled(
      { name: undefined, key: undefined, data, parent: undefined, from: -1, indent: -1 },
      document.contents,
      0
    )
  }

  find(path: readonly string[]): Entry | undefined {
    return path.reduce<Entry | undefined>(
      (entry, name) => entry?.children.find((child) => child.name === name),
      this.root
    )
  }

  private filled(
    base: Omit<Entry, 'index' | 'position' | 'children' | 'start' | 'to' | 'kind' | 'spelling'>,
    value: unknown,
    fallback: number
  ): Entry {
    const range = isScalar(value) || isCollection(value) ? value.range : undefined
    const [start, to] = range && range[0] < range[1] ? range : [fallback, fallback]
    const index = this.entries.length - (base.parent ? 0 : 1)
    const entry: Entry = {
      ...base,
      index,
      position: base.parent?.children.length ?? 0,
      children: [],
      start,
      to,
      kind: kindOf(value),
      spelling: this.preserveNumbers ? spellingOf(value) : undefined
    }
    if (base.parent) this.entries.push(entry)
    if (isMap(value)) this.addFields(entry, value)
    else if (isSeq(value)) this.addItems(entry, value.items)
    return entry
  }

  private addFields(parent: Entry, map: YAMLMap): void {
    const { items } = map
    const names = namesOf(map, parent.data)
    const places = items.map(
      ({ key }) => (isScalar(key) || isCollection(key) ? key.range : undefined) ?? ([0, 0] as const)
    )
    // Vor dem ersten Schlüssel kann noch ein Anker stehen; die Spalte der übrigen stimmt.
    const isBlock = parent.kind === 'block'
    const indent = isBlock
      ? places.reduce((least, [from]) => Math.min(least, columnOf(this.text, from)), Infinity)
      : Infinity
    for (const [at, { key: node, value }] of items.entries()) {
      const name = names[at]!
      const [from, keyEnd] = places[at]!
      const data = (parent.data as Record<string, unknown>)[name]
      const spelling = this.keySpelling(node, from, keyEnd)
      const key = { to: keyEnd, spelling }
      parent.children.push(this.filled({ name, key, data, parent, from, indent }, value, keyEnd))
    }
  }

  private keySpelling(node: unknown, from: number, to: number): string | undefined {
    if (!this.preserveNumbers) return undefined
    if (!isScalar(node) || !isNumericKeyName(node.value)) return spellingOf(node)
    // Die Spanne enthält das Tag vor `!!str 42` nicht. Ohne Anführungszeichen würde der Textschlüssel zur Zahl.
    // Ein impliziter Schlüssel darf nur eine Zeile und höchstens 1024 Zeichen beanspruchen.
    const raw = this.text.slice(from, to)
    if (node.type?.startsWith('QUOTE') && raw.length <= 1024 && !/[\r\n]/.test(raw)) return raw
    return JSON.stringify(node.value)
  }

  private addItems(parent: Entry, items: readonly unknown[]): void {
    let done = parent.start
    for (const [at, value] of items.entries()) {
      const isBlock = parent.kind === 'block'
      const from = isBlock ? this.nextDash(done) : this.startOf(value, done)
      const indent = isBlock ? columnOf(this.text, from) : Infinity
      const data = (parent.data as unknown[])[at]
      const base = { name: undefined, key: undefined, data, parent, from, indent }
      const item = this.filled(base, value, from + (isBlock ? 1 : 0))
      parent.children.push(item)
      done = item.to
    }
  }

  private startOf(value: unknown, fallback: number): number {
    return ((isScalar(value) || isCollection(value)) && value.range?.[0]) || fallback
  }

  /** Jeder Listeneintrag hat ein `-`; übersprungen werden nur die in einem Schlüssel. */
  private nextDash(from: number): number {
    while (this.dash < this.dashes.length - 1 && this.dashes[this.dash]! < from) this.dash++
    return this.dashes[this.dash++] ?? from
  }
}

/** Der Eintrag selbst und die, in denen er steht, von innen nach außen. */
function* ancestry(entry: Entry | undefined): Generator<Entry, void> {
  for (let one = entry; one; one = one.parent) yield one
}

/** Wozu ein Kommentar gehört, hinter dem noch etwas in seiner Zeile steht. */
function placeBehind({ at }: Comment, before: Entry): Place {
  // Hinter der Klammer einer Sammlung gehört er zu ihr, nicht zu ihrem letzten Eintrag.
  const closed = [...ancestry(before)].findLast(({ kind, to }) => kind === 'flow' && to <= at)
  return { entry: closed ?? before, slot: 'behind' }
}

/** Wozu ein Kommentar in eigener Zeile gehört; in einem Block sagt es seine Einrückung. */
function placeAlone({ at, column }: Comment, before: Entry, next: Entry | undefined): Place {
  if (before.kind !== 'block' && at < before.start) return { entry: before, slot: 'above' }
  const around = [...ancestry(before)]
  const open = around.find(({ kind, start, to }) => kind === 'flow' && start < at && at < to)
  const owner = open ?? around.find(({ indent }) => indent < column)!
  return next && [...ancestry(next.parent)].includes(owner)
    ? { entry: next, slot: 'above' }
    : { entry: owner, slot: 'below' }
}

function placeOf(comment: Comment, before: Entry, next: Entry | undefined): Place {
  const place = comment.behind === undefined ? placeAlone(comment, before, next) : placeBehind(comment, before)
  // Über und hinter dem ganzen Kopf ist kein Platz.
  if (place.entry.parent || place.slot === 'below') return place
  return next ? { entry: next, slot: 'above' } : { entry: place.entry, slot: 'below' }
}

/** Woran ein Listeneintrag mit geänderten Feldern zu erkennen ist: am Verweis eines Blockers, an Person und Zeit einer Review. */
const IDENTITY = ['ref', 'by', 'at']

type KeyOf = (entry: Entry) => string | undefined

/** JSON allein setzt `NaN`, Unendlichkeiten und `null` gleich, ebenso beide Nullen. */
const valueKey = (value: unknown) =>
  JSON.stringify(value, (_: string, part: unknown) => {
    if (typeof part === 'string') return `s${part}`
    if (Object.is(part, -0)) return 'n-0'
    if (typeof part === 'number' && !Number.isFinite(part)) return `n${part}`
    return part
  })

function identityOf({ data }: Entry): string | undefined {
  if (typeof data !== 'object' || data === null) return undefined
  const fields = IDENTITY.map((name) => (data as Record<string, unknown>)[name])
  return fields.some((field) => field !== undefined) ? JSON.stringify(fields) : undefined
}

/** Die Einträge unter ihrem Schlüssel; ohne Schlüssel fehlen sie. */
function byKey(entries: readonly Entry[], keyOf: KeyOf): Map<string, Entry[]> {
  const groups = new Map<string, Entry[]>()
  for (const entry of entries) {
    const key = keyOf(entry)
    if (key === undefined) continue
    const alike = groups.get(key)
    if (alike) alike.push(entry)
    else groups.set(key, [entry])
  }
  return groups
}

/** Zu jedem alten Eintrag der erste freie neue mit demselben Schlüssel. */
function pairedBy(olds: readonly Entry[], nexts: readonly Entry[], keyOf: KeyOf): Map<Entry, Entry> {
  const free = byKey(nexts, keyOf)
  return new Map(
    olds.flatMap((old) => {
      const next = free.get(keyOf(old) ?? '')?.shift()
      return next ? [[old, next] as const] : []
    })
  )
}

/** Dieselben Einträge zweier Listen, wo immer sie stehen: erst die mit gleichem Inhalt, dann die mit gleicher Kennung. */
function sameItems(olds: readonly Entry[], nexts: readonly Entry[], contentOf: KeyOf): Map<Entry, Entry> {
  const equal = pairedBy(olds, nexts, contentOf)
  const taken = new Set(equal.values())
  const left = nexts.filter((entry) => !taken.has(entry))
  const alike = pairedBy(
    olds.filter((entry) => !equal.has(entry)),
    left,
    identityOf
  )
  return new Map([...equal, ...alike])
}

function sameChildren(old: Entry, next: Entry, contentOf: KeyOf, order?: readonly number[]): Map<Entry, Entry> {
  if (order) {
    const pairs = new Map<Entry, Entry>()
    for (const [at, item] of next.children.entries()) {
      const original = old.children[order[at]!]
      if (original) pairs.set(original, item)
    }
    return pairs
  }
  if (Array.isArray(old.data) !== Array.isArray(next.data)) return new Map()
  if (Array.isArray(old.data)) return sameItems(old.children, next.children, contentOf)
  const named = new Map(next.children.map((entry) => [entry.name, entry]))
  return new Map(old.children.flatMap((entry) => (named.has(entry.name) ? [[entry, named.get(entry.name)!]] : [])))
}

/** Wo ein verschobenes Feld jetzt steht. */
function targetOf(field: Entry, { to, asItem }: MovedField, next: Outline): Entry | undefined {
  const lower = (data: unknown): string => String(data).toLowerCase()
  const found = to.map((path) => {
    const target = next.find(path)
    return asItem ? target?.children.find(({ data }) => lower(data) === lower(field.data)) : target
  })
  return found.find((target) => target !== undefined)
}

/** Zu jedem Eintrag des alten Kopfs derselbe im neuen; der Eintrag fehlt, wenn es ihn dort nicht mehr gibt. */
function sameEntries(
  old: Outline,
  next: Outline,
  contentOf: KeyOf,
  { moved = [], listOrder }: RewrittenHead
): Map<Entry, Entry> {
  const targets = new Map(
    moved.flatMap((move) => {
      const field = old.find(move.from)
      return field ? [[field, targetOf(field, move, next)] as const] : []
    })
  )
  const pairs = new Map([[old.root, next.root]])
  for (const [field, target] of targets) if (target) pairs.set(field, target)
  const ordered = listOrder && old.find([listOrder.field])
  // Die Schleife sieht auch, was sie selbst anfügt.
  for (const [one, other] of pairs) {
    const children = sameChildren(one, other, contentOf, one === ordered ? listOrder?.from : undefined)
    for (const [child, same] of children) if (!targets.has(child)) pairs.set(child, same)
  }
  return pairs
}

/** Wo der Kommentar im neuen Kopf steht: Was dort keinen Platz hat, ohne zu einem Text oder Nachbarn zu gehören, kommt darüber. */
function slotIn({ kind, name, parent }: Entry, slot: Slot): Slot {
  if (slot === 'behind') return kind === 'block' && parent && name === undefined ? 'above' : slot
  return slot === 'below' && kind === 'literal' ? 'above' : slot
}

interface Insertion {
  at: number
  /** Der Text bis hier weicht dem neuen; ohne Angabe keiner. */
  to?: number
  /** Kommentare unter einem Eintrag stehen vor denen über dem nächsten, die tieferen zuerst. */
  order: number
  text: string
}

/** Eine Zahl steht nach dem Kommentar über ihr. */
const AFTER_COMMENTS = 2

/** Wo im neuen Kopf eine Zahl, die dieselbe blieb, anders steht als im alten: als Wert oder als Schlüssel. */
function respelled(pairs: ReadonlyMap<Entry, Entry>, { text }: Outline): Insertion[] {
  const spell = (from: number, to: number, spelling: string | undefined): Insertion[] =>
    spelling === undefined || text.slice(from, to) === spelling
      ? []
      : [{ at: from, to, order: AFTER_COMMENTS, text: spelling }]
  return [...pairs].flatMap(([old, next]) => [
    ...(old.key && next.key && old.name === next.name ? spell(next.from, next.key.to, old.key.spelling) : []),
    ...(Object.is(old.data, next.data) ? spell(next.start, next.to, old.spelling) : [])
  ])
}

/** Setzt die Kommentare an ihre Einträge im neuen Text und die Zahlen in ihrer alten Schreibweise. */
class Insertions {
  private readonly next: Outline
  private readonly list: Insertion[]
  /** Der letzte Kommentar hinter einem Eintrag bleibt dort, weitere stehen darüber. */
  private readonly behind = new Map<Entry, Comment>()

  constructor(next: Outline, places: readonly (Place & { comment: Comment })[], numbers: readonly Insertion[]) {
    this.next = next
    this.list = [...numbers]
    for (const { entry, slot, comment } of places) if (slot === 'behind') this.behind.set(entry, comment)
    for (const { entry, slot, comment } of places) {
      const isLast = slot !== 'behind' || this.behind.get(entry) === comment
      this.list.push(this.insertion(comment, entry, isLast ? slotIn(entry, slot) : 'above'))
    }
  }

  applied(): string {
    const { text } = this.next
    let at = 0
    let out = ''
    for (const one of this.list.toSorted((a, b) => a.at - b.at || a.order - b.order)) {
      out += text.slice(at, one.at) + one.text
      at = one.to ?? one.at
    }
    return out + text.slice(at)
  }

  private insertion({ text, behind, gap }: Comment, entry: Entry, slot: Slot): Insertion {
    if (slot === 'behind') return { at: this.lineEnd(entry), order: 0, text: behind ?? ` ${text}` }
    const line = (indent: number): string => `${' '.repeat(indent)}${text}\n${gap}`
    if (slot === 'above') {
      const at = this.lineStart(entry.from)
      return { at, order: 1, text: line(/^ */.exec(this.next.text.slice(at, entry.from))![0].length) }
    }
    const indent = entry.parent ? entry.indent + 2 : 0
    return { at: this.endOf(entry), order: -indent, text: line(indent) }
  }

  private lineStart(at: number): number {
    return this.next.text.lastIndexOf('\n', at - 1) + 1
  }

  /** Das Ende der Zeile, in der ein einfacher Wert endet oder eine Sammlung beginnt. */
  private lineEnd({ kind, from, to }: Entry): number {
    const end = this.next.text.indexOf('\n', kind === 'block' || kind === 'literal' ? from : to)
    return end < 0 ? this.next.text.length : end
  }

  /** Der Anfang der Zeile nach allem, was zu diesem Eintrag gehört. */
  private endOf(entry: Entry): number {
    let last = entry
    while (last.children.length) last = last.children.at(-1)!
    const after = this.next.entries[last.index + 1]
    return after ? this.lineStart(after.from) : this.next.text.length
  }
}

/** Der Feldpfad zu einem verschobenen Zahlenschlüssel, soweit er sich ohne Pfadzeichen melden lässt. */
function displacedNumber(pairs: ReadonlyMap<Entry, Entry>): string | undefined {
  for (const [old, next] of pairs) {
    if (old.key?.spelling === undefined || old.position === next.position) continue
    return [...ancestry(old)]
      .flatMap(({ name }) => name ?? [])
      .reverse()
      .join('.')
  }
  return undefined
}

/**
 * `next` mit den Kommentaren aus `old`, jeder bei demselben Feld oder Eintrag, und mit jeder Zahl, die dieselbe blieb, in
 * ihrer Schreibweise aus `old`. `listOrder` ordnet auch gleiche Einträge eindeutig zu. `undefined`, wenn ein Kopf sich nicht
 * lesen lässt oder sich das Ergebnis nicht genau so wieder liest wie `next`.
 */
export function keepYamlComments(head: RewrittenHead): string | undefined {
  const { old, next, read, preserveNumbers = false, movedNumberKey } = head
  if (!preserveNumbers && !old.includes('#')) return next
  const [before, after] = [read(old), read(next)]
  if (!before || !after || after.faulty) return undefined
  const from = new Outline(old, before, preserveNumbers)
  if (!preserveNumbers && !from.comments.length) return next
  const into = new Outline(next, after, preserveNumbers)
  const encode = preserveNumbers ? valueKey : (value: unknown) => JSON.stringify(value)
  const pairs = sameEntries(from, into, ({ data }) => encode(data), head)
  const displaced = preserveNumbers ? displacedNumber(pairs) : undefined
  if (displaced !== undefined) {
    movedNumberKey?.(displaced)
    return undefined
  }
  let seen = -1
  const places = from.comments.flatMap((comment) => {
    while ((from.entries[seen + 1]?.from ?? Infinity) < comment.at) seen++
    const { entry, slot } = placeOf(comment, from.entries[seen] ?? from.root, from.entries[seen + 1])
    const target = pairs.get(entry)
    return target ? [{ entry: target, slot, comment }] : []
  })
  const text = new Insertions(into, places, preserveNumbers ? respelled(pairs, into) : []).applied()
  if (text === next) return next
  const isWhole = marksIn(text).comments.length === places.length
  const checked = isWhole && read(text)
  return checked && !checked.faulty && encode(checked.data) === encode(after.data) ? text : undefined
}
