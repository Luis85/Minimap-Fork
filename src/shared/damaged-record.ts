/**
 * Was der Text einer beschädigten Akte noch über ihren Pull Request verrät (native-pull-requests/29): Branch, Nummer und
 * ID, Feld für Feld gelesen. Es dient nur einer Frage, nämlich ob daneben eine zweite Akte entstehen darf (E295, E296,
 * E298); die Werte einer Akte liest allein `pull-request-record.ts`. App und Skripte nutzen diese eine Regel.
 *
 * Ein Branch gilt nur als lesbar, wenn sein ganzes Feld sicher dasteht: Bricht die Datei darin ab oder steckt ein fremdes
 * Zeichen darin, wäre der Rest der Name eines anderen Branchs, und der richtige bekäme eine zweite Akte. Im Zweifel ist
 * er nicht lesbar.
 *
 * Git erlaubt in einem Namen auch Zeichen wie `(`, `&` und `%`. Sie gelten in einem Kopf ohne Fehler und in
 * Anführungszeichen; sonst können sie von einem Schaden stammen, und der Name ist nur zweifelhaft.
 *
 * Rein, ohne Node. Aufrufer geben den YAML-Leser und die Prüfung von Branchnamen mit.
 */
import { isMap, isScalar, Lexer, type YAMLMap } from 'yaml'
import { readRecordTextFields, readTextNumber } from './record-head.ts'
import type { readYamlHead } from './yaml-head.ts'

interface Readers {
  /** `readYamlHead`. */
  read: typeof readYamlHead
  /** `isSafeRefName`. */
  isBranch: (name: string) => boolean
}

/** Zu welchem Pull Request eine Akte gehört, soweit sie es sagt. */
export interface RecordIdentity {
  /** Fehlt, wenn er nicht eindeutig dasteht: gar nicht, nicht als Text, nicht sicher ganz oder mit zwei Werten. */
  branch: string | undefined
  /** Ist der Branch nicht lesbar: die Anfänge der Namen, die mittendrin abbrechen. */
  cut: string[]
  /** Weitere Namen, die es sein können: Auch für sie entsteht keine zweite Akte. Lesbar ist der Branch damit nicht. */
  doubtful: string[]
  numbers: number[]
  ids: string[]
}

/** Länger ist kein Feld, das einen Branch, eine Fassung oder eine ID nennt, und öfter nennt es kein Konflikt. */
const MAX_FIELD = 2000
const MAX_VALUES = 20
/** So lang darf ein Kopf sein, der als Ganzes zählt, in Zeichen. */
const MAX_WHOLE = 512_000

const CONFLICT_MARK = /^(?:<{7}|={7}|>{7}|\|{7})(?: |$)/
const countStarts = (lines: readonly string[], start: string): number =>
  lines.filter((line) => line.startsWith(start)).length
/** Ob jeder Konflikt, der in den Zeilen beginnt, dort auch endet. */
const isWhole = (lines: readonly string[]): boolean => countStarts(lines, '<<<<<<<') === countStarts(lines, '>>>>>>>')

const linesOf = (text: string): string[] =>
  text
    .replace(/^\uFEFF/, '')
    .replaceAll('\r\n', '\n')
    .split('\n')
/** Die Nummer der Zeile, die den Kopf beendet; -1 ohne Anfang oder Ende. */
const endOf = (lines: readonly string[]): number => (lines[0] === '---' ? lines.indexOf('---', 1) : -1)

type Whole = { data: Record<string, unknown> } | { fields: YAMLMap }

/**
 * Der YAML-Leser erkennt auch eingerückte Zuordnungen, Anker und explizite Schlüssel.
 * Bei doppelten Schlüsseln oder einem Folgedokument zählen nur die direkten Felder
 * des ersten Dokuments. Wie bei der Anzeige wird aus dem zweiten nichts übernommen.
 */
export function wholeHead(text: string, { read }: Pick<Readers, 'read'>): Whole | undefined {
  const lines = linesOf(text)
  const end = endOf(lines)
  if (end < 0) return undefined
  const yaml = `${lines.slice(1, end).join('\n')}\n`
  const parsed = read(yaml, {
    ignore: 'errors',
    maxLength: MAX_WHOLE,
    prepare: (document) => {
      readRecordTextFields(document)
    }
  })
  if (!parsed) return undefined
  const { data, fault, document, skipped } = parsed
  if (!fault) {
    return typeof data === 'object' && data !== null && !Array.isArray(data)
      ? { data: data as Record<string, unknown> }
      : undefined
  }
  if (fault.kind === 'syntax' || skipped.length || document.errors.length) return undefined
  return isMap(document.contents) ? { fields: document.contents } : undefined
}

/**
 * Wo der Kopf spätestens endet: bei einem Codeblock oder einer Überschrift. Ohne Leerzeile davor ist `#` ein Kommentar im
 * Kopf, wie in `unread.ts`; danach kann es beides sein.
 */
function titleOf(lines: readonly string[]): number {
  const isTitle = (line: string, at: number) => line.startsWith('#') && !lines[at - 1]?.trim()
  return lines.findIndex((line, at) => line.startsWith('```') || isTitle(line, at))
}

interface HeadLines {
  /**
   * Die Zeilen des Kopfs ohne Konfliktmarken und dazu die erste danach. Ohne Anfang oder Ende, oder wenn ein Konflikt über
   * das Ende reicht: alles bis zur ersten Überschrift. Bricht die Datei im Kopf ab, ist die letzte Zeile die, in der sie
   * endet.
   */
  sure: string[]
  /** Alle Zeilen, die noch zum Kopf gehören können; mehr als `sure`, wenn nicht feststeht, wo er endet. */
  possible: string[]
  isUnsure: boolean
}

/** Auch bei einem Syntaxfehler im ersten Dokument kann das nächste noch lesbar sein.
 * Dessen Felder gehören nicht zur Akte. Ein erster expliziter Dokumentanfang ist erlaubt. */
function firstDocument(lines: string[]) {
  let started = false
  for (let i = lines[0] === '---' ? 1 : 0; i < lines.length; i++) {
    const line = lines[i]!
    if (line === '---') break
    if (/^\.\.\.(?:[ \t]|$)/.test(line) || (started && /^---[ \t]/.test(line))) return lines.slice(0, i + 1)
    if (!/^\s*(?:#|%|$)/.test(line)) started = true
  }
  return lines
}

function headLines(text: string): HeadLines {
  const lines = firstDocument(linesOf(text))
  const end = endOf(lines)
  const title = titleOf(lines)
  const upToTitle = title < 0 ? lines : lines.slice(0, title + 1)
  const isClosed = end > 0 && isWhole(lines.slice(0, end))
  const head = isClosed ? lines.slice(1, end + 1) : upToTitle
  const sure = isWhole(head) ? head.filter((line) => !CONFLICT_MARK.test(line)) : []
  // Eine Überschrift vor dem Ende: Es kann auch eine Linie im Text darunter sein.
  if (end < 0) return { sure, possible: lines.filter((line) => !CONFLICT_MARK.test(line)), isUnsure: true }
  return { sure, possible: sure, isUnsure: isClosed && title >= 0 && title < end }
}

/** Eine Stelle, an der ein Feld ganz links steht. */
interface Place {
  /** Die Nummer der ersten Zeile und die der ersten danach. */
  from: number
  to: number
  /** Mit den eingerückten Zeilen darunter. */
  text: string
  /** Dasselbe ohne den Schlüssel. */
  value: string
}

/** Jede Stelle mit diesem Feld. */
function placesOf(lines: readonly string[], key: string): Place[] {
  const start = new RegExp(`^(?:"${key}"|'${key}'|${key})[ \\t]*:(?=\\s|$)`)
  const places: Place[] = []
  for (const [from, line] of lines.entries()) {
    const found = start.exec(line)
    if (!found) continue
    let to = from + 1
    while (to < lines.length && /^(?:\s|$)/.test(lines[to]!)) to++
    const text = lines.slice(from, to).join('\n')
    places.push({ from, to, text, value: text.slice(found[0].length).trim() })
  }
  return places
}

/** Die verschiedenen Werte dieser Stellen; zu viele Stellen heißen „nicht lesbar“. */
function distinct<T>(places: readonly Place[], valueOf: (place: Place) => T): (T | undefined)[] {
  if (places.length > MAX_VALUES) return [undefined]
  return [...new Set(places.map(valueOf))]
}

/** Ob ein Text in Anführungszeichen, so wie `Lexer` ihn abgrenzt, auch endet. */
function isClosed(quoted: string): boolean {
  if (quoted.startsWith("'")) return quoted.split("'").length % 2 === 1
  // Das letzte `"` steht für sich selbst, wenn davor eine ungerade Zahl von `\\` steht.
  let last = quoted.length - 2
  while (quoted[last] === '\\') last--
  return quoted.length > 1 && quoted.endsWith('"') && (quoted.length - last) % 2 === 0
}

/** Ob in einem Feld eine Klammer oder ein Anführungszeichen offen bleibt; was danach steht, kann noch dazugehören. */
function staysOpen(field: string): boolean {
  if (!/["'[{]/.test(field)) return false
  let depth = 0
  let isScalar = false
  for (const lexeme of new Lexer().lex(field)) {
    // Nach diesem Zeichen kommt ein Wert ohne Anführungszeichen, auch wenn er nur aus einer Klammer besteht.
    const isMark = !isScalar
    isScalar = lexeme === '\u001F'
    if (!isMark) continue
    if (/^["']/.test(lexeme) && !isClosed(lexeme)) return true
    if (/^[[{]$/.test(lexeme)) depth++
    else if (/^[\]}]$/.test(lexeme)) depth = Math.max(0, depth - 1)
  }
  return depth > 0
}

/** Die Zeile, ab der ein offenes Zeichen gelten kann; ohne eines das Ende. */
function openFrom(lines: readonly string[]): number {
  let from = 0
  for (let to = 1; to <= lines.length; to++) {
    if (to < lines.length && /^(?:\s|$)/.test(lines[to]!)) continue
    if (staysOpen(lines.slice(from, to).join('\n'))) return from + 1
    from = to
  }
  return lines.length
}

/**
 * Zeilen, die sicher kein Rest eines umbrochenen Werts sind: ein Feld, ein Kommentar oder eine Überschrift, das Ende des
 * Kopfs oder eines Codeblocks, eine schließende Klammer.
 */
const OWN_LINE = /^(?:(?:"[^"]*"|'[^']*'|[\w.-]+)[ \t]*:(?:\s|$)|#+(?:\s|$)|-{3}\s*$|\.{3}\s*$|```|[\]}][\s,\]}]*$)/

/** Diese Zeichen gelten in einem Namen überall; Git erlaubt mehr, aber jedes andere kann von einem Schaden stammen. */
const NAME = /^[\p{L}\p{M}\p{N}._/+@#-]+/u
const isPlain = (name: string): boolean => NAME.exec(name)?.[0] === name
/** Der Name ohne die übrigen Zeichen: So hieß er, wenn sie von einem Schaden stammen. */
const plainOf = (name: string): string => name.replace(/[^\p{L}\p{M}\p{N}._/+@#-]+/gu, '')

/** Ob ein Wert als Name eines Branchs taugt. U+FFFD steht für ein Zeichen, das sich nicht lesen ließ. */
const isName = (value: unknown, { isBranch }: Readers): value is string =>
  typeof value === 'string' && isBranch(value) && !value.includes('\uFFFD')

/** Die ausgeschriebene Zahl ohne Tag und Anführungszeichen. */
function numberSource(contents: unknown, key: string): string | undefined {
  const node = isMap(contents) ? contents.get(key, true) : undefined
  return isScalar(node) && typeof node.value === 'number' ? node.source : undefined
}

/** Der Wert eines Felds allein gelesen, bei einer Zahl auch die Schreibweise vor der Umwandlung. */
function readValue({ text }: Place, key: string, { read }: Readers) {
  let source: string | undefined
  const isText = key === 'branch' || key === 'head' || key === 'id'
  const data = read(text, {
    ignore: 'warnings',
    maxLength: MAX_FIELD,
    ...(isText && {
      prepare: (document) => {
        readRecordTextFields(document, [key])
        source = numberSource(document.contents, key)
      }
    })
  })?.data
  const value = (data as Record<string, unknown> | null | undefined)?.[key]
  return { value, source }
}

/** Dasselbe, aber nur, wenn der Wert sicher nur zu diesem Feld gehört. */
function valueIn(place: Place, key: string, readers: Readers): unknown {
  const { text } = place
  const { value } = readValue(place, key, readers)
  // Der Rest einer Klammer, die eine Zeile davor begann, gehört nicht zum Wert.
  const isRest = typeof value === 'string' && /[,}\]]$/.test(value) && !/:\s*["']/.test(text)
  return isRest ? undefined : value
}

/** Der Name in einem Feld, wenn es für sich genommen sicher ganz ist. */
function nameIn(lines: readonly string[], place: Place, key: string, readers: Readers): string | undefined {
  // Ein Anker und ein fremdes Tag nähmen dem Namen den Anfang weg.
  if (!OWN_LINE.test(lines[place.to] ?? '') || /^(?:&|!(?!!str\s))/.test(place.value)) return undefined
  const value = valueIn(place, key, readers)
  if (!isName(value, readers)) return undefined
  const isQuoted = /^(?:!!str\s+)?["']/.test(place.value)
  return isQuoted || isPlain(value) ? value : undefined
}

/** Wo der Branch steht: in Fassung 1 unter `head`, im Konflikt zählen beide. */
function branchKeys(versions: readonly unknown[]): string[] {
  const first = versions.includes(1)
  return [...(first ? ['head'] : []), ...(first && versions.length === 1 ? [] : ['branch'])]
}

/** Der Branch aus dem Text eines Kopfs mit Fehlern. */
function branchIn(lines: readonly string[], keys: readonly string[], readers: Readers): string | undefined {
  const open = openFrom(lines)
  const found = keys.flatMap((key) =>
    distinct(placesOf(lines, key), (place) => (place.from < open ? nameIn(lines, place, key, readers) : undefined))
  )
  const [branch, ...others] = new Set(found)
  return others.length ? undefined : branch
}

/** Was in einem Feld als Name dasteht, auch wenn es nicht sicher ganz ist: der Wert, ohne einen der Text der Zeile. */
function writtenIn(place: Place, key: string, readers: Readers): { name: string; numeric: boolean } | undefined {
  const [raw = ''] = place.value.slice(0, MAX_FIELD).split(/\n|\s#/, 1)
  const { value, source } = readValue(place, key, readers)
  const numeric = typeof value === 'number'
  const name = (numeric ? source : value) ?? raw.trimEnd()
  return isName(name, readers) ? { name, numeric } : undefined
}

/** Die zweifelhaften Namen: wegen eines Zeichens, das Git erlaubt, oder weil nicht feststeht, wo der Kopf endet. */
function doubtfulNames({ possible, isUnsure }: HeadLines, keys: readonly string[], readers: Readers): string[] {
  const names = keys.flatMap((key) =>
    placesOf(possible, key)
      .slice(0, MAX_VALUES)
      .flatMap((place) => {
        const written = writtenIn(place, key, readers)
        if (!written || written.numeric || !isPlain(written.name)) return written?.name ?? []
        return (isUnsure && nameIn(possible, place, key, readers)) || []
      })
  )
  return [...new Set(names)]
}

/** Womit die Namen beginnen, die nicht sicher ganz dastehen. */
function cutNames(lines: readonly string[], readers: Readers): string[] {
  return ['branch', 'head'].flatMap((key) =>
    distinct(placesOf(lines, key), (place) =>
      nameIn(lines, place, key, readers) === undefined
        ? NAME.exec(place.value.replace(/^(?:!!str\s+)?["']/, ''))?.[0]
        : undefined
    ).filter((name) => name !== undefined)
  )
}

/** Die Nummern im Block `github`; stehen darin mehrere, alle. */
function linkedNumbers(lines: readonly string[], readers: Readers): unknown[] {
  const places = new Map(placesOf(lines, 'github').map((place) => [place.text, place]))
  return [...places.values()].flatMap((place) => {
    const block = valueIn(place, 'github', readers) as { number?: unknown } | null | undefined
    if (block !== undefined) return [block?.number]
    const found = place.text.matchAll(/(^|[\s{,])["']?number["']?[ \t]*:[ \t]*["']?(\d{1,15})(?=["'\s,}]|$)/g)
    return Array.from(found, (match) => Number(match[2]))
  })
}

const numbersOf = (values: readonly unknown[]): number[] =>
  values.filter((value): value is number => Number.isInteger(value))
const idsOf = (values: readonly unknown[]): string[] =>
  values.filter((id): id is string => typeof id === 'string' && id !== '')

/** Der vollständige Zahlenwert des Branches aus der YAML-Quelle, auch bei einer einzeiligen Map. */
function writtenBranch(text: string, key: string, { read, isBranch }: Readers): string | undefined {
  const lines = linesOf(text)
  const end = endOf(lines)
  if (end < 0) return undefined
  let source: string | undefined
  const head = read(`${lines.slice(1, end).join('\n')}\n`, {
    ignore: 'warnings',
    maxLength: MAX_WHOLE,
    prepare: ({ contents }) => {
      source = numberSource(contents, key)
    }
  })
  return head && source !== undefined && isBranch(source) ? source : undefined
}

/** Dasselbe aus einem Kopf, der sich ohne Fehler lesen ließ; in Fassung 1 heißen und stehen die Felder anders. */
function identityOf(
  head: Readonly<Record<string, unknown>>,
  text: string,
  lines: HeadLines,
  readers: Readers
): Omit<RecordIdentity, 'cut'> {
  const first = head['schema_version'] === 1
  const key = first ? 'head' : 'branch'
  const branch = head[key]
  const number = first ? head['number'] : (head['github'] as { number?: unknown } | null | undefined)?.number
  const written = typeof branch === 'number' ? writtenBranch(text, key, readers) : undefined
  const doubtful = typeof branch === 'number' ? doubtfulNames(lines, [key], readers) : []
  return {
    branch: isName(branch, readers) ? branch : undefined,
    doubtful: written === undefined ? doubtful : [written],
    numbers: numbersOf([number]),
    ids: idsOf([head['id']])
  }
}

/** Alle gleichnamigen Felder auf genau dieser Ebene. yaml.get würde nur einen Wert zurückgeben. */
function direct(map: unknown, key: string): unknown[] {
  return isMap(map)
    ? map.items.flatMap((pair) => (isScalar(pair.key) && pair.key.value === key ? [pair.value] : []))
    : []
}

const valueOf = (node: unknown): unknown => (isScalar(node) ? node.value : undefined)

/** Für Textfelder gilt E335 auch dann, wenn derselbe Schlüssel mehrfach vorkommt. */
function textOf(node: unknown): unknown {
  readTextNumber(node)
  return valueOf(node)
}

/** Was ein ganzes Feld des beschädigten Kopfs noch über den Branch aussagt. */
function nameOfNode(node: unknown, readers: Readers) {
  const value = textOf(node)
  if (!isScalar(node)) return {}
  const name = typeof value === 'number' ? node.source : value
  if (!isName(name, readers)) return {}
  const quoted = node.type === 'QUOTE_DOUBLE' || node.type === 'QUOTE_SINGLE'
  const certain = typeof value === 'string' && !node.anchor && (!node.tag || node.tag === 'tag:yaml.org,2002:str')
  return { name, branch: certain && (quoted || isPlain(name)) ? name : undefined }
}

/**
 * Dieselbe Zuordnung in Block- und Flussschreibweise. Nur Felder der Akte zählen,
 * weder Kommentare noch gleichnamige Einträge in fremden Unterfeldern.
 */
function identityFromMap(contents: YAMLMap, readers: Readers): Omit<RecordIdentity, 'cut'> {
  const fields = (key: string) => direct(contents, key)
  const versions = [...new Set(fields('schema_version').map(valueOf))]
  const keys = branchKeys(versions)
  const names = keys.flatMap(fields).map((node) => nameOfNode(node, readers))
  const found = new Set(names.map(({ branch }) => branch))
  const branch = names.length <= MAX_VALUES && found.size === 1 ? names[0]?.branch : undefined
  const numbers = [
    ...(keys.includes('head') ? fields('number') : []),
    ...(keys.includes('branch') ? fields('github').flatMap((node) => direct(node, 'number')) : [])
  ]
  return {
    branch,
    doubtful: names.flatMap(({ name }) => (name && name !== branch ? [name] : [])),
    numbers: [...new Set(numbersOf(numbers.map(valueOf)))],
    ids: [...new Set(idsOf(fields('id').map(textOf)))]
  }
}

/** Dasselbe Feld für Feld aus einem Kopf mit Fehlern. */
function identityIn(head: HeadLines, readers: Readers): Omit<RecordIdentity, 'cut'> {
  const { sure: lines } = head
  const valuesOf = (key: string) => distinct(placesOf(lines, key), (place) => valueIn(place, key, readers))
  const versions = valuesOf('schema_version')
  const keys = branchKeys(versions)
  const branch = branchIn(lines, keys, readers)
  return {
    branch,
    doubtful: doubtfulNames(head, keys, readers).filter((name) => name !== branch),
    numbers: numbersOf([...(versions.includes(1) ? valuesOf('number') : []), ...linkedNumbers(lines, readers)]),
    ids: idsOf(valuesOf('id'))
  }
}

/** Jede gelesene Nummer und ID zählt, auch wenn sie in einer zweiten Fassung desselben Felds steht. */
export function recordIdentity(text: string, readers: Readers, head?: Whole): RecordIdentity {
  const lines = headLines(text)
  const fields = head && 'fields' in head ? identityFromMap(head.fields, readers) : undefined
  const known =
    head && 'data' in head ? identityOf(head.data, text, lines, readers) : (fields ?? identityIn(lines, readers))
  const names = [...known.doubtful, known.branch ?? ''].filter((name) => !isPlain(name)).map(plainOf)
  const doubtful = [...new Set([...known.doubtful, ...names.filter(readers.isBranch)])]
  return { ...known, doubtful, cut: !fields && known.branch === undefined ? cutNames(lines.possible, readers) : [] }
}
