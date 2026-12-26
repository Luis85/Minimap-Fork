/**
 * Ändert einzelne Werte im YAML-Kopf einer fremden Datei und lässt den übrigen Text Zeichen für Zeichen stehen. Das
 * ganze Dokument neu zu schreiben (`toString` von `yaml`) hielt den Hauptprozess auf: Je Umbruch rückt es um die ganze
 * Tiefe ein, und in gefalteten Texten sucht es je Leerzeile bis zum Ende. Hier geht nur durch `yaml`, was Minimap
 * selbst setzt. Gelesen wird mit `yaml-head.ts`. Rein, ohne Node und ohne Texte.
 */
import { Document, isMap, isNode, isScalar, Scalar, stringify, type Pair, type Range, type YAMLMap } from 'yaml'
import { splitHead } from './frontmatter'
import { isRecord } from './util/as-object'
import { MAX_HEAD, readYamlHead } from './yaml-head'

type Data = Record<string, unknown>
type YamlHead = Pick<NonNullable<ReturnType<typeof readYamlHead>>, 'document' | 'data' | 'skipped'>

interface PatchOptions extends Pick<NonNullable<Parameters<typeof readYamlHead>[1]>, 'ignore' | 'maxLength'> {
  /** Ab welcher Breite `yaml` einen gesetzten Text umbricht; ohne Angabe nie. */
  lineWidth?: number
  /**
   * Ein geänderter Wert steht neu in der Schreibweise von `yaml`, ohne den Kommentar dahinter. Sonst behält er
   * Anführungszeichen und Kommentar.
   */
  restyle?: boolean
}

interface Style extends Required<Pick<PatchOptions, 'lineWidth' | 'restyle'>> {
  /** Ob ein mehrzeiliger Text als Blocktext (`|-`, `>-`) stehen darf, sonst nur in Anführungszeichen. */
  blockQuote: boolean
}

/** `text` ersetzt die Zeichen von `from` bis vor `to`. */
interface Edit {
  from: number
  to: number
  text: string
  /** Der Eintrag davor, wenn er keinen Wert hat: Was hinter ihm übergangen wurde, stünde sonst vor dem neuen. */
  behind?: number
}

/** Wo ein Eintrag steht: sein Schlüssel ab `from`, sein Wert von `start` bis `to`, mit Kommentar dahinter bis `end`. */
interface Place {
  /** `undefined`, wenn der Schlüssel kein Text ist; so einen setzt Minimap nie. */
  key: string | undefined
  value: unknown
  from: number
  start: number
  to: number
  end: number
}

const same = (a: unknown, b: unknown): boolean => a === b || JSON.stringify(a) === JSON.stringify(b)
const rangeOf = (node: unknown): Range | undefined => (isNode(node) ? (node.range ?? undefined) : undefined)

/** Ein Eintrag als YAML; in `{…}` in einer Zeile. */
function entryText(key: string, value: unknown, flow: boolean, { lineWidth, blockQuote }: Style): string {
  if (!flow) {
    return stringify({ [key]: value }, { lineWidth, blockQuote, aliasDuplicateObjects: false }).replace(/\n$/, '')
  }
  const document = new Document({ [key]: value }, { aliasDuplicateObjects: false })
  if (isMap(document.contents)) document.contents.flow = true
  return document.toString({ lineWidth: 0, flowCollectionPadding: false }).trim().slice(1, -1)
}

/**
 * Ein neuer einfacher Wert in der Schreibweise des alten: Die Anführungszeichen bleiben, wie der Nutzer sie setzt.
 * `undefined`, wenn einer der beiden eine Liste oder ein Abschnitt ist.
 */
function scalarLike(old: unknown, value: unknown): Scalar | undefined {
  if (!isScalar(old) || (typeof value === 'object' && value !== null)) return undefined
  const scalar = new Scalar(value)
  if (old.type) scalar.type = old.type
  return scalar
}

/** So tief rückt Minimap einen Blocktext gegen seinen Schlüssel höchstens ein; darüber steht er in Anführungszeichen. */
const MAX_BLOCK_INDENT = 16

/** Der Eintrag mit seinem Blocktext um `indent` Zeichen eingerückt. Gibt YAML die Tiefe an (`|2`), bleibt er. */
function deeperBlock(entry: string, indent: number): string {
  if (indent <= 2 || indent > MAX_BLOCK_INDENT || !/^[^\n]*: [|>][-+]?\n/.test(entry)) return entry
  return entry.replace(/\n(?!\n)/g, `\n${' '.repeat(indent - 2)}`)
}

/** Der Kommentar hinter `|` oder `>` am Anfang eines Blocktexts. */
const blockNote = (value: string): string => /^[|>][-+\d]*([ \t]+#[^\r\n]*)/.exec(value)?.[1] ?? ''

/** Der Wert mit diesem Kommentar: in einem Blocktext hinter dessen erster Zeile, sonst am Ende. */
const withNote = (value: string, note: string): string =>
  /^[|>]/.test(value) ? value.replace(/\n|$/, (end) => note + end) : value + note

function placeOf({ key, value }: Pair): Place {
  const [from, keyEnd] = rangeOf(key) ?? [0, 0]
  const [start, to, end] = rangeOf(value) ?? [keyEnd, keyEnd, keyEnd]
  return { key: isScalar(key) && typeof key.value === 'string' ? key.value : undefined, value, from, start, to, end }
}

/** Ändert die Einträge eines Abschnitts. `text` ist der Kopf, auf den die Stellen der Knoten zeigen. */
class MapPatch {
  private readonly text: string
  private readonly map: YAMLMap | undefined
  private readonly style: Style
  private readonly flow: boolean
  private readonly places: Place[]
  private readonly indent: string

  constructor(text: string, map: YAMLMap | undefined, style: Style) {
    this.text = text
    this.map = map
    this.style = style
    this.flow = Boolean(map?.flow)
    this.places = (map?.items ?? []).map((pair) => this.explicit(placeOf(pair)))
    // Vor dem ersten Schlüssel kann auch ein Anker, ein Tag oder `?` stehen.
    this.indent = this.flow ? '' : /^ */.exec(text.slice(this.lineStart(this.places[0]?.from ?? 0)))![0]
  }

  /** Was sich ändert, damit aus `before` `after` wird. Ein Wert `undefined` entfernt seinen Schlüssel. */
  edits(before: Data, after: Data): Edit[] {
    const changed = [...new Set([...Object.keys(before), ...Object.keys(after)])].filter(
      (key) => !same(before[key], after[key])
    )
    const added: string[] = []
    const edits = changed.flatMap((key) => {
      const at = this.places.findIndex((place) => place.key === key)
      if (at >= 0) return this.change(at, before[key], after[key])
      added.push(this.entry(key, after[key]))
      return []
    })
    if (!added.length) return edits
    const last = this.places.at(-1)
    return [...edits, this.insertion(added, last?.key === undefined || after[last.key] !== undefined)]
  }

  /** Ein Schlüssel hinter `?` beginnt damit; sonst stünde sein neuer Eintrag im Schlüssel. */
  private explicit(place: Place): Place {
    // In `{…}` stehen alle Einträge oft in einer Zeile; je Eintrag ihren Anfang abzusuchen, wäre quadratisch.
    if (this.flow) return place
    const before = /\?\s+$/.exec(this.text.slice(this.lineStart(place.from), place.from))
    return before ? { ...place, from: place.from - before[0].length } : place
  }

  /** Die Einträge mit dem Text, den `write` zum bisherigen gibt; neue stehen am Ende des Kopfs. */
  rewritten(writers: ReadonlyMap<string, EntryWriter>): Edit[] | undefined {
    const edits: Edit[] = []
    const added: string[] = []
    for (const [key, write] of writers) {
      const at = this.places.findIndex((place) => place.key === key)
      const edit = at < 0 ? undefined : this.section(at)
      const text = write(edit && this.unindented(edit.text), this.flow)
      if (text === undefined) return undefined
      if (edit) edits.push({ ...edit, text: this.indented(text) })
      else added.push(this.indented(text))
    }
    return added.length ? [...edits, this.flow ? this.insertion(added, true) : this.appended(added)] : edits
  }

  /** Der Eintrag `key` als `text`, ohne `text` fällt er weg. `undefined`, wenn schon keiner da ist. */
  written(key: string, text: string | undefined): Edit | undefined {
    const at = this.places.findIndex((place) => place.key === key)
    if (at < 0) {
      if (text === undefined) return undefined
      return this.flow ? this.insertion([text], true) : this.appended([text])
    }
    const { from, to } = this.places[at]!
    if (text !== undefined) return { from, to: this.flow ? to : this.lastLineEnd(from, to), text }
    if (this.flow) return this.flowRemoval(at)
    return { from: this.lineStart(from), to: this.lineAfter(this.lastLineEnd(from, to)), text: '' }
  }

  /** Das Ende der letzten Zeile eines Eintrags; Leer- und Kommentarzeilen danach gehören nicht zu ihm. */
  private lastLineEnd(from: number, to: number): number {
    const last = from + this.text.slice(from, to).trimEnd().length
    const end = this.text.indexOf('\n', last)
    if (end < 0) return this.text.length
    return this.text[end - 1] === '\r' ? end - 1 : end
  }

  /** Ein Eintrag in `{…}` mit seinem Komma, dem dahinter oder sonst dem davor; allein in seinen Zeilen mit ihnen. */
  private flowRemoval(at: number): Edit {
    const { from, to } = this.places[at]!
    const comma = /^(?:\s|#[^\n]*\n)*,/.exec(this.text.slice(to))
    const before = this.places[at - 1]?.to ?? from
    if (!comma && /^[ \t]*,[ \t]*$/.test(this.text.slice(before, from))) return { from: before, to, text: '' }
    const until = to + (comma?.[0].length ?? 0)
    const rest = /^[ \t]*(?:(?:#[^\n]*)?\r?\n)?/.exec(this.text.slice(until))![0]
    const start = this.lineStart(from)
    const alone = rest.endsWith('\n') && !this.text.slice(start, from).trim()
    if (alone) return { from: start, to: until + rest.length, text: '' }
    return { from, to: until + /^[ \t]*/.exec(rest)![0].length, text: '' }
  }

  private appended(added: string[]): Edit {
    const end = this.text.length
    return { from: end, to: end, text: added.map((entry) => `${this.indent}${entry}\n`).join('') }
  }

  private section(at: number): Edit {
    const { from } = this.places[at]!
    const to = this.sectionEnd(at)
    return { from, to, text: this.text.slice(from, to) }
  }

  /** Das Ende eines Eintrags vor dem nächsten, ohne Leerzeilen und Kommentare, die zu diesem gehören. */
  private sectionEnd(at: number): number {
    const { from, to } = this.places[at]!
    if (this.flow) return to
    const next = this.places[at + 1]
    const lines = this.text.slice(from, next ? this.lineStart(next.from) : this.text.length).split('\n')
    const isOutside = (line: string): boolean =>
      line.trim() === '' || (line.startsWith(`${this.indent}#`) && lines.length > 1)
    while (isOutside(lines.at(-1) ?? 'x')) lines.pop()
    return from + lines.join('\n').replace(/\r$/, '').length
  }

  private indented(text: string): string {
    return text.replace(/\n(?!\n)/g, `\n${this.indent}`)
  }

  private unindented(text: string): string {
    return text.replace(/\r\n/g, '\n').replaceAll(`\n${this.indent}`, '\n')
  }

  private lineStart(at: number): number {
    return this.text.lastIndexOf('\n', at - 1) + 1
  }

  /** Der Anfang der nächsten Zeile, `at` selbst, wenn dort eine beginnt. */
  private lineAfter(at: number): number {
    if (this.text[at - 1] === '\n') return at
    return this.text.indexOf('\n', at) + 1 || this.text.length
  }

  private entry(key: string, value: unknown): string {
    return this.indented(entryText(key, value, this.flow, this.style))
  }

  /**
   * So weit muss ein Blocktext vor den Leer- und Kommentarzeilen nach der Zeile von `at` eingerückt sein, damit keine zu
   * ihm gehört: weiter als ein Kommentar oder Tabulator, so weit wie Leerzeichen allein.
   */
  private indentBefore(at: number): number {
    const lines = /( *)([#\t][^\n]*)?\r?(?:\n|$)/gy
    lines.lastIndex = this.lineAfter(at)
    return [...this.text.matchAll(lines)].reduce(
      (deepest, [, spaces, rest]) => Math.max(deepest, spaces!.length + (rest ? 1 : 0)),
      0
    )
  }

  private change(at: number, before: unknown, after: unknown): Edit[] {
    const place = this.places[at]!
    const { value } = place
    if (after === undefined) return [this.removal(at)]
    if (isMap(value) && isRecord(before) && isRecord(after))
      return new MapPatch(this.text, value, this.style).edits(before, after)
    return [this.replacement(place, after)]
  }

  /** Ein einfacher Wert weicht an seiner Stelle, jeder andere und ein leerer samt Schlüssel. */
  private replacement({ key = '', value, from, start, to, end }: Place, after: unknown): Edit {
    const scalar = this.style.restyle ? undefined : scalarLike(value, after)
    const at = scalar && start < to ? start : from
    // `end` zählt auch Kommentare auf den Zeilen danach mit; die bleiben.
    const line = isScalar(value) ? Math.min(end, this.lineAfter(to)) : end
    const old = this.text.slice(at, scalar ? to : line)
    // Der Umbruch am Ende bleibt, und nach `name:` ohne Wert der Platz vor einem Kommentar.
    const replaced = start < to ? old.replace(/\r?\n$/, '') : old.trimEnd()
    const until = at + replaced.length
    // Eine Folgezeile, die so tief steht wie der neue Blocktext, gehörte sonst zu ihm.
    const indent = this.indentBefore(until) - this.indent.length
    const text = this.indented(deeperBlock(entryText(key, scalar ?? after, this.flow, this.style), indent))
    if (at === from) return { from, to: until, text }
    return { from: at, to: until, text: withNote(text.slice(`${key}: `.length), blockNote(old)) }
  }

  private removal(at: number): Edit {
    const place = this.places[at]!
    if (!this.flow) return { from: this.lineStart(place.from), to: this.lineAfter(place.end), text: '' }
    return { from: place.from, to: this.places[at + 1]?.from ?? this.closing(), text: '' }
  }

  private closing(): number {
    return (this.map?.range?.[1] ?? 1) - 1
  }

  /** Neue Einträge hinter dem letzten; ohne `lastStays` fällt er im selben Zug weg. */
  private insertion(added: string[], lastStays: boolean): Edit {
    const last = this.places.at(-1)
    if (this.flow) {
      const at = last && lastStays ? last.to : this.closing()
      return { from: at, to: at, text: (last && lastStays ? ', ' : '') + added.join(', ') }
    }
    const at = last ? this.lineAfter(last.end) : this.text.length
    const text = added.map((entry) => `${this.indent}${entry}\n`).join('')
    return { from: at, to: at, text, ...(last && last.start === last.to && { behind: last.from }) }
  }
}

/**
 * Der neue Text eines Eintrags `schlüssel: wert` zu seinem bisherigen, ohne die Einrückung des Abschnitts und mit
 * Zeilenenden `\n`; `old` fehlt, wenn es ihn noch nicht gibt. `flow`: Er steht in `{…}`. `undefined`: Er bleibt nicht heil.
 */
export type EntryWriter = (old: string | undefined, flow: boolean) => string | undefined

function applied(text: string, edits: readonly Edit[]): string {
  let at = 0
  let out = ''
  for (const edit of edits.toSorted((a, b) => a.from - b.from)) {
    out += text.slice(at, edit.from) + edit.text
    at = edit.to
  }
  return out + text.slice(at)
}

/** Der Kopf im Text der Datei, so weit ihn beide Schreiber brauchen: der Abschnitt, sein Text und wo er steht. */
function headIn(source: string, { document: { contents } }: YamlHead) {
  const yaml = splitHead(source)?.yaml
  if (yaml === undefined || (contents !== null && !isMap(contents))) return undefined
  const start = source.indexOf('\n') + 1
  const eol = /^\r?\n/.exec(source.slice(start + yaml.length, start + yaml.length + 2))?.[0] ?? ''
  // Mit dem Umbruch vor der Schlusslinie: So endet jeder Eintrag mit seiner Zeile.
  return { map: contents ?? undefined, text: yaml + eol, start }
}

/** Die Datei mit den Änderungen, oder `undefined`, wenn eine über etwas geht, das der Leser ohne Meldung überging. */
function withEdits(source: string, { skipped }: YamlHead, start: number, text: string, edits: readonly Edit[]) {
  if (edits.some(({ from, to, behind = from }) => skipped.some((at) => behind <= at && at < to))) return undefined
  const crlf = source[start - 2] === '\r'
  const own = crlf ? edits.map((edit) => ({ ...edit, text: edit.text.replace(/\n/g, '\r\n') })) : edits
  return source.slice(0, start) + applied(text, own) + source.slice(start + text.length)
}

/**
 * Die Daten `after`, wie sie sich lesen, sobald etwas hinter dem Kopf der Datei `source` steht: Der Umbruch vor der
 * Schlusslinie fehlt im gelesenen Kopf, zählt aber zu einem Text mit `|+` am Ende, sobald noch ein Eintrag folgt.
 */
export function withLastBreak(
  source: string,
  reading: Parameters<typeof readYamlHead>[1],
  before: unknown,
  after: Data
): Data {
  const yaml = splitHead(source)?.yaml ?? ''
  if (!isRecord(before) || !/[|>]\d?\+/.test(yaml)) return after
  const full = readYamlHead(`${yaml}\n`, reading)?.data
  if (!isRecord(full)) return after
  return Object.fromEntries(
    Object.entries(after).map(([key, value]) => [key, same(value, before[key]) ? full[key] : value])
  )
}

/**
 * Der Text der Datei, in dem `writers` je Schlüssel des Kopfs seinen Eintrag neu schreibt, etwa eine Liste, deren
 * Kommentare bleiben sollen. Alles andere bleibt Zeichen für Zeichen. `undefined`, wenn der Kopf kein Abschnitt ist,
 * ein Eintrag sich nicht schreiben ließ oder etwas verloren ginge. Ob sich das Ergebnis wie gewollt liest, prüft der
 * Aufrufer.
 */
export function rewriteYamlEntries(
  source: string,
  head: YamlHead,
  writers: ReadonlyMap<string, EntryWriter>
): string | undefined {
  const found = headIn(source, head)
  const edits =
    found && new MapPatch(found.text, found.map, { lineWidth: 0, restyle: false, blockQuote: true }).rewritten(writers)
  return edits && withEdits(source, head, found.start, found.text, edits)
}

/**
 * Der Text der Datei, in deren Kopf der Eintrag `key` jetzt `text` ist (`schlüssel: wert` in einer Zeile), ohne `text`
 * fehlt er. Anders als bei `patchYamlHead` steht der Wert genau so da, und Kommentare in den Zeilen danach bleiben auch
 * beim Entfernen. `head` ist mit dem Umbruch vor der Schlusslinie gelesen. `undefined` wie bei `rewriteYamlEntries`;
 * ob sich das Ergebnis wie gewollt liest, prüft der Aufrufer.
 */
export function writeYamlEntry(
  source: string,
  head: YamlHead,
  key: string,
  text: string | undefined
): string | undefined {
  const found = headIn(source, head)
  if (!found) return undefined
  const edit = new MapPatch(found.text, found.map, { lineWidth: 0, restyle: false, blockQuote: true }).written(
    key,
    text
  )
  return edit ? withEdits(source, head, found.start, found.text, [edit]) : source
}

/**
 * Der Text der Datei, deren Kopf `head` jetzt die Daten `after` trägt: Nur was sich gegen `head.data` unterscheidet,
 * wird ersetzt, ein Wert `undefined` entfernt seinen Schlüssel, neue Schlüssel stehen am Ende ihres Abschnitts.
 * `undefined`, wenn der Kopf kein Abschnitt ist, sich danach nicht genau so wieder liest (etwa über `maxLength`) oder
 * die Änderung über etwas geht, das der Leser ohne Meldung überging (`skipped`). Schlüssel und Zahlen, die `data` nur
 * anders nennt (`1.10`), bleiben im Text und halten nicht auf. Ein neuer Blocktext steht tiefer als die Kommentare
 * danach, oder in Anführungszeichen, wo er sie sonst mitnähme.
 */
export function patchYamlHead(
  source: string,
  head: YamlHead,
  after: Data,
  { lineWidth = 0, restyle = false, ...reading }: PatchOptions = {}
): string | undefined {
  const found = headIn(source, head)
  if (!found) return undefined
  const before = isRecord(head.data) ? head.data : {}
  const write = (blockQuote: boolean): string | undefined => {
    const edits = new MapPatch(found.text, found.map, { lineWidth, restyle, blockQuote }).edits(before, after)
    return edits.length ? withEdits(source, head, found.start, found.text, edits) : source
  }
  const isWanted = (written: string): boolean => {
    if (written === source) return true
    const reread = readYamlHead(splitHead(written)?.yaml ?? '', reading)
    if (!reread) return false
    return same(reread.data, after) || same(reread.data, withLastBreak(source, reading, head.data, after))
  }
  const written = write(true)
  if (written === undefined || isWanted(written)) return written
  // Ein Blocktext nimmt mit, was nach ihm tief genug steht, einer in Anführungszeichen nicht.
  const quoted = write(false)
  return quoted !== undefined && quoted !== written && isWanted(quoted) ? quoted : undefined
}

/** Tiefer verschachtelte Daten schreibt Minimap nicht neu. Die Köpfe dieses Repositorys sind höchstens vier Ebenen tief. */
const MAX_DEPTH = 64

const childrenOf = (value: unknown): readonly unknown[] =>
  Array.isArray(value) ? value : isRecord(value) ? Object.values(value) : []

/** Mindestens so viele Zeichen belegt ein Wert auf dieser Ebene: Jede seiner Zeilen ist um die ganze Tiefe eingerückt. */
function leastLength(value: unknown, indent: number): number {
  if (typeof value !== 'string') return childrenOf(value).length ? 0 : indent
  return value.length + indent * (1 + (value.match(/\n+/g)?.length ?? 0))
}

/**
 * Ob sich gelesene Daten ganz neu als YAML schreiben lassen (`stringify` mit `lineWidth: 0`), ohne aufzuhalten oder zu
 * werfen: höchstens `MAX_DEPTH` Ebenen und geschätzt nicht länger, als der Leser einen Kopf nimmt. Für Schreiber, die
 * keinen Text zum Ändern haben, sonst gilt `patchYamlHead`. Ebene für Ebene, damit die Tiefe den Stapel nicht belastet.
 */
export function canRewriteYaml(data: unknown): boolean {
  let level: readonly unknown[] = [data]
  let length = 0
  for (let depth = 0; level.length; depth++) {
    const indent = 2 * Math.max(0, depth - 1)
    for (const value of level) length += leastLength(value, indent)
    if (depth > MAX_DEPTH || length > MAX_HEAD) return false
    level = level.flatMap(childrenOf)
  }
  return true
}
