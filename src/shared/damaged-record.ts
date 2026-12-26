/**
 * Was der Text einer beschädigten Akte noch über ihren Pull Request verrät (native-pull-requests/29): Branch, Nummer und
 * ID, Feld für Feld gelesen. Es dient nur einer Frage, nämlich ob daneben eine zweite Akte entstehen darf (E295, E296,
 * E298); die Werte einer Akte liest allein `pull-request-record.ts`. App und Skripte nutzen diese eine Regel.
 *
 * Ein Branch gilt nur als lesbar, wenn sein ganzes Feld sicher dasteht: Bricht die Datei darin ab oder steckt ein fremdes
 * Zeichen darin, wäre der Rest der Name eines anderen Branchs, und der richtige bekäme eine zweite Akte. Im Zweifel ist
 * er nicht lesbar.
 *
 * Rein, ohne Node; die Skripte laden das Modul direkt, darum importiert es im Lauf nur `yaml`, und die Leser gibt der
 * Aufrufer mit.
 */
import { Lexer } from 'yaml'

interface Readers {
  /** `readYamlHead`. */
  read: (yaml: string, options: { ignore: 'warnings'; maxLength: number }) => { data: unknown } | undefined
  /** `isSafeRefName`. */
  isBranch: (name: string) => boolean
}

/** Zu welchem Pull Request eine Akte gehört, soweit sie es sagt. */
export interface RecordIdentity {
  /** Fehlt, wenn er nicht eindeutig dasteht: gar nicht, nicht als Text, nicht sicher ganz oder mit zwei Werten. */
  branch: string | undefined
  /** Ist der Branch nicht lesbar: die Anfänge der Namen, die mittendrin abbrechen. */
  cut: string[]
  numbers: number[]
  ids: string[]
}

/** Länger ist kein Feld, das einen Branch, eine Fassung oder eine ID nennt, und öfter nennt es kein Konflikt. */
const MAX_FIELD = 2000
const MAX_VALUES = 20

const CONFLICT_MARK = /^(?:<{7}|={7}|>{7}|\|{7})(?: |$)/
const countStarts = (lines: readonly string[], start: string): number =>
  lines.filter((line) => line.startsWith(start)).length
/** Ob jeder Konflikt, der in den Zeilen beginnt, dort auch endet. */
const isWhole = (lines: readonly string[]): boolean => countStarts(lines, '<<<<<<<') === countStarts(lines, '>>>>>>>')

/**
 * Die Zeilen des Kopfs ohne Konfliktmarken und dazu die erste danach. Ohne Anfang oder Ende, oder wenn ein Konflikt über das
 * Ende reicht: alles bis zur ersten Überschrift. Bricht die Datei im Kopf ab, ist die letzte Zeile die, in der sie endet.
 */
function headLines(text: string): string[] {
  const lines = text
    .replace(/^\uFEFF/, '')
    .replaceAll('\r\n', '\n')
    .split('\n')
  const end = lines[0] === '---' ? lines.indexOf('---', 1) : -1
  const title = lines.findIndex((line) => /^(?:#|```)/.test(line))
  const upToTitle = title < 0 ? lines : lines.slice(0, title + 1)
  const head = end > 0 && isWhole(lines.slice(0, end)) ? lines.slice(1, end + 1) : upToTitle
  return isWhole(head) ? head.filter((line) => !CONFLICT_MARK.test(line)) : []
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

/** Aus diesen Zeichen besteht ein Name; Git erlaubt mehr, aber jedes andere kann von einem Schaden stammen. */
const NAME = /^[\p{L}\p{M}\p{N}._/+@#-]+/u
const isPlain = (name: string): boolean => NAME.exec(name)?.[0] === name

/** Ob ein Wert als Name eines Branchs taugt. Ein Komma gehört in Anführungszeichen dazu, sonst trennt es Einträge. */
const isName = (value: unknown, { isBranch }: Readers): value is string =>
  typeof value === 'string' && isBranch(value) && value.split(',').every((part) => !part || isPlain(part))

/** Der Wert eines Felds allein gelesen; `undefined`, wenn das nicht ohne Fehler geht. */
function valueIn({ text }: Place, key: string, { read }: Readers): unknown {
  const data = read(text, { ignore: 'warnings', maxLength: MAX_FIELD })?.data as
    | Record<string, unknown>
    | null
    | undefined
  const value = data?.[key]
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

/** Der Branch aus dem Text eines Kopfs mit Fehlern; in Fassung 1 heißt das Feld `head`, im Konflikt zählen beide. */
function branchIn(lines: readonly string[], versions: readonly unknown[], readers: Readers): string | undefined {
  const first = versions.includes(1)
  const keys = [...(first ? ['head'] : []), ...(first && versions.length === 1 ? [] : ['branch'])]
  const open = openFrom(lines)
  const found = keys.flatMap((key) =>
    distinct(placesOf(lines, key), (place) => (place.from < open ? nameIn(lines, place, key, readers) : undefined))
  )
  const [branch, ...others] = new Set(found)
  return others.length ? undefined : branch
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

/** Dasselbe aus einem Kopf, der sich ohne Fehler lesen ließ; in Fassung 1 heißen und stehen die Felder anders. */
function identityOf(head: Readonly<Record<string, unknown>>, readers: Readers): Omit<RecordIdentity, 'cut'> {
  const first = head['schema_version'] === 1
  const branch = first ? head['head'] : head['branch']
  const number = first ? head['number'] : (head['github'] as { number?: unknown } | null | undefined)?.number
  return {
    branch: isName(branch, readers) ? branch : undefined,
    numbers: numbersOf([number]),
    ids: idsOf([head['id']])
  }
}

/** `numbers` und `ids` nennen jeden Wert. `head`: der Kopf, wenn er sich ohne Fehler lesen ließ. */
export function recordIdentity(
  text: string,
  readers: Readers,
  head?: Readonly<Record<string, unknown>>
): RecordIdentity {
  const lines = headLines(text)
  const valuesOf = (key: string) => distinct(placesOf(lines, key), (place) => valueIn(place, key, readers))
  const versions = valuesOf('schema_version')
  const known = head
    ? identityOf(head, readers)
    : {
        branch: branchIn(lines, versions, readers),
        numbers: numbersOf([...(versions.includes(1) ? valuesOf('number') : []), ...linkedNumbers(lines, readers)]),
        ids: idsOf(valuesOf('id'))
      }
  return { ...known, cut: known.branch === undefined ? cutNames(lines, readers) : [] }
}
