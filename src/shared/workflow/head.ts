/**
 * Der Kopf (Frontmatter) von Tickets und `spec.md`: Felder lesen, setzen und entfernen (workflow-board/92). Köpfe, wie
 * Minimap sie schreibt (`isOwnForm`: je Feld eine Zeile oder `- …`-Zeilen), gehen Zeile für Zeile. Jeden anderen liest
 * und ändert `yaml`: Geschrieben wird nur, was sich danach mit dem neuen Wert und sonst unverändert liest, sonst
 * lehnt der Schreiber mit `head` ab. Rein, ohne Dateizugriff.
 */
import { isMap, isScalar, isSeq, Scalar } from 'yaml'
import { splitHead } from '../frontmatter'
import { jsonLine, markdownShape, stripBom } from '../text-shape'
import { isRecord } from '../util/as-object'
import { readYamlHead } from '../yaml-head'
import { writeYamlEntry } from '../yaml-write'
import {
  edit,
  escapeRegExp,
  frontmatterField,
  normalize,
  readList,
  scalar,
  splitMarkdown,
  type FieldValue,
  type HeadEdit,
  type HeadRefused
} from './head-lines'
import { statusBesideHead } from './status-line'

const HEAD_REFUSED: HeadRefused = { reason: 'head' }

// Die Teile der eigenen Form. Ein Text in "…" ist zugleich JSON, sonst läse `scalar` ihn anders als YAML.
const QUOTED = String.raw`"(?:[^"\\\u0000-\u001f]|\\(?:["\\/bfnrt]|u[0-9a-fA-F]{4}))*"`
// Jede Folge von Leerzeichen hat nur eine Stelle, die sie nimmt: Zwei nebeneinander, oder eine Suche bis ans Ende von
// jedem Leerzeichen aus, bräuchten bei einer Zeile ohne Schluss quadratisch lange (ein Kopf hat bis zu 1 MB).
const listOf = (item: string): string => String.raw`\[ *(?:${item}(?: *, *${item})* *)?\]`
/** Ein Text ohne Anführungszeichen, der nichts Mehrzeiliges, keinen Anker und keinen Kommentar beginnt. */
const PLAIN = String.raw`(?!["'|>[{&*!#])[^ \t](?:[^ \t]|[ \t]+(?![ \t#]|$))*`
const VALUE = [
  QUOTED,
  "'(?:[^']|'')*'",
  listOf(QUOTED),
  // Ohne Komma und Fluchtzeichen in den Einträgen: So trennt `readList` sie.
  listOf(String.raw`(?:"[^"\\,]*"|'[^',\\]*'|[\w./@-]+)`),
  PLAIN
].join('|')
const FIELD_LINE = new RegExp(String.raw`^[\p{L}_](?:[\p{L}\p{N}_ .-]*[\p{L}\p{N}_.-])?:(?: +(${VALUE}))? *$`, 'u')
const ITEM_LINE = new RegExp(
  String.raw`^( *)- +(?:${QUOTED}|'(?:[^']|'')*'|(?=[\p{L}\p{N}_./~])(?!.*(?::(?: |$)|[ \t]#)).*)$`,
  'u'
)
const FREE_LINE = /^(?: *|#.*)$/

/** Eine Zeile der eigenen Form: ein Feld mit Wert, eines ohne, ein `- …`-Eintrag mit seinem Einzug, eine freie Zeile. */
type OwnLine = { kind: 'field' | 'open' | 'free' } | { kind: 'item'; indent: number }

function ownLine(line: string): OwnLine | undefined {
  const field = FIELD_LINE.exec(line)
  if (field) return { kind: field[1] ? 'field' : 'open' }
  const item = ITEM_LINE.exec(line)
  if (item) return { kind: 'item', indent: item[1]!.length }
  return FREE_LINE.test(line) ? { kind: 'free' } : undefined
}

/**
 * Ob jede Zeile des Kopfs für sich steht: ein nicht eingerücktes Feld mit einem Wert, der in ihr endet, ein `- …`-Eintrag
 * direkt unter einem leeren Feld, eine Leerzeile oder ein nicht eingerückter Kommentar. Dort liest und ändert der Weg
 * über Zeilen nie etwas von einem anderen Feld, auch wenn YAML an einem Wert wie `Fix: Absturz` scheitert.
 */
function isOwnForm(frontmatter: string): boolean {
  // An diesen Zeichen endet für `.` und `$` eine Zeile, für YAML nicht.
  if (/[\r\u2028\u2029]/.test(frontmatter)) return false
  let above: OwnLine | undefined
  for (const text of frontmatter.split('\n')) {
    const line = ownLine(text)
    if (!line || (line.kind === 'item' && !continuesList(above, line.indent))) return false
    above = line
  }
  return true
}

/** Ob ein Eintrag mit diesem Einzug unter dieser Zeile steht: direkt unter einem leeren Feld oder einem Eintrag daneben. */
const continuesList = (above: OwnLine | undefined, indent: number): boolean =>
  above?.kind === 'item' ? above.indent === indent : above?.kind === 'open'

type Head = NonNullable<ReturnType<typeof readYamlHead>>

/**
 * Der Kopf mit `yaml` gelesen, wie ihn ein anderes Programm sieht: mit dem Umbruch vor der Schlusslinie, der zu einem
 * Text mit `|+` am Ende zählt. `undefined`, wenn er sich nicht ganz lesen lässt oder keine Felder hat.
 */
function wholeHead(yaml: string): { head: Head; data: Record<string, unknown> } | undefined {
  const head = readYamlHead(yaml && `${yaml}\n`, { ignore: 'warnings' })
  const data = head?.data ?? {}
  return head && isRecord(data) ? { head, data } : undefined
}

/** Ein einfacher Wert, wie `frontmatterField` ihn läse, stünde er in einer Zeile. */
function lineOf(node: Scalar): string {
  if (typeof node.value !== 'string') return node.source ?? ''
  if (node.type === Scalar.PLAIN && !node.value.includes('\n')) return node.value
  const isBlock = node.type === Scalar.BLOCK_LITERAL || node.type === Scalar.BLOCK_FOLDED
  return JSON.stringify(isBlock ? node.value.trimEnd() : node.value)
}

/** Was ein Eintrag einer Liste ist; `undefined`, wenn er sich nicht lesen lässt. */
type ItemReader = (item: Scalar) => string | undefined

/** Zum Ändern zählt nur Text: Eine Zahl stünde danach in Anführungszeichen da, also mit anderem Wert. */
const textItem: ItemReader = ({ value }) => (typeof value === 'string' ? value : undefined)

/** Zum Anzeigen auch eine Zahl, wie sie dasteht: `[02, 03]` sind die Tickets 02 und 03. */
const shownItem: ItemReader = (item) => textItem(item) ?? (item.value === null ? undefined : item.source)

/** Der Wert eines Felds im gelesenen Kopf; abgelehnt für einen Abschnitt und eine Liste, die `itemOf` nicht ganz liest. */
function nodeValue({ document }: Head, key: string, itemOf: ItemReader): FieldValue | HeadRefused {
  const { contents } = document
  if (!isMap(contents) || !contents.has(key)) return undefined
  const node: unknown = contents.get(key, true)
  // Ein Feld ohne Wert in Klammern: `{ status }`.
  if (!node) return ''
  if (isScalar(node)) return lineOf(node)
  if (!isSeq(node)) return HEAD_REFUSED
  const items = node.items.map((item) => (isScalar(item) ? itemOf(item) : undefined))
  return items.every((item) => typeof item === 'string') ? items : HEAD_REFUSED
}

/** Der Kopf, wenn es einen gibt, der nicht in der eigenen Form steht. */
const foreignHead = (frontmatter: string | undefined): string | undefined =>
  frontmatter === undefined || isOwnForm(frontmatter) ? undefined : frontmatter

/** Liest die Felder eines Kopfs, der nicht in der eigenen Form steht: `{ reason }`, wenn der ganze Wert nicht zu lesen ist. */
function wholeFields(foreign: string, itemOf: ItemReader): (key: string) => FieldValue | HeadRefused {
  const whole = wholeHead(foreign)
  return whole ? (key) => nodeValue(whole.head, key, itemOf) : () => HEAD_REFUSED
}

/** Liest die Felder eines Kopfs, um sie zu ändern: `{ reason }`, wenn der ganze Wert nicht zu lesen ist. */
function fieldsOf(frontmatter: string | undefined): (key: string) => FieldValue | HeadRefused {
  const foreign = foreignHead(frontmatter)
  return foreign === undefined ? (key) => frontmatterField(frontmatter, key) : wholeFields(foreign, textItem)
}

const isRefused = (value: FieldValue | HeadRefused): value is HeadRefused =>
  typeof value === 'object' && 'reason' in value

/** Der Leser eines Kopfs; alle Felder eines Kopfs kommen aus ihm, sonst fehlte neben einem gelesenen Feld ein anderes. */
export interface FieldReader {
  /** Der ganze Wert in jeder Form des Kopfs. Lässt er sich so nicht lesen, gilt seine Zeile, nur zum Anzeigen. */
  field: (key: string) => FieldValue
  /**
   * Ob diese Felder fehlen oder sich ganz lesen, `texts` als Text, `lists` als Liste oder Text. Nur dann entscheiden
   * sie, ob etwas starten darf. In der eigenen Form gilt dafür die Zeile, nur `- …`-Zeilen sind auch dort kein Text.
   */
  isCertain: (fields: { texts: readonly string[]; lists: readonly string[] }) => boolean
}

/** Liest die Felder eines Kopfs für das Board. */
export function fieldReader(frontmatter: string | undefined): FieldReader {
  const foreign = foreignHead(frontmatter)
  if (foreign === undefined) {
    const field = (key: string): FieldValue => frontmatterField(frontmatter, key)
    return { field, isCertain: ({ texts }) => !texts.some((key) => Array.isArray(field(key))) }
  }
  const whole = wholeFields(foreign, shownItem)
  return {
    field: (key) => {
      const value = whole(key)
      return isRefused(value) ? frontmatterField(foreign, key) : value
    },
    // Unter `<<` mischen manche Leser weitere Felder in den Kopf; `yaml` tut es nicht.
    isCertain: ({ texts, lists }) =>
      whole('<<') === undefined &&
      texts.every((key) => typeof (whole(key) ?? '') === 'string') &&
      !lists.some((key) => isRefused(whole(key)))
  }
}

/** Ob der Kopf das Feld hat, in jeder Form. */
export const hasField = (markdown: string, name: string): boolean =>
  fieldReader(splitMarkdown(normalize(markdown)).frontmatter).field(name) !== undefined

/** Der Text in einem Feldwert; eine Liste ist keiner. */
export const textOf = (value: FieldValue): string => (Array.isArray(value) ? '' : scalar(value))

/** Ob diese Felder fehlen oder sich ganz als Text lesen: Nur dann darf ein neuer Wert aus ihnen entstehen. */
function areTexts(markdown: string, names: readonly string[]): boolean {
  const field = fieldsOf(splitMarkdown(normalize(markdown)).frontmatter)
  return names.every((name) => typeof (field(name) ?? '') === 'string')
}

/** Der Text unverändert, wenn sich die Felder `names` ganz als Text lesen (`areTexts`), sonst die Ablehnung. */
export function readable(markdown: HeadEdit, ...names: string[]): HeadEdit {
  return typeof markdown !== 'string' || areTexts(markdown, names) ? markdown : HEAD_REFUSED
}

/** Ob der Kopf nicht in der eigenen Form steht. */
export const isForeign = (markdown: string): boolean =>
  foreignHead(splitMarkdown(normalize(markdown)).frontmatter) !== undefined

/** Was ohne Anführungszeichen kein Text wäre: Wahrheitswerte, Zahlen und ein bloßer Strich. */
const NOT_TEXT =
  /^(?:true|false|null|yes|no|on|off|~|[\d.]+|-+|-?\.(?:inf|nan)|-?[\d.]+(?:e[-+]?\d+)?|0x[\da-f]+|0o[0-7]+)$/i

/** Ein Wert fürs Frontmatter: Listen und Text mit Sonderzeichen als JSON, das YAML ebenso liest; ein Wahrheitswert bloß. */
function yamlValue(value: string | readonly string[] | boolean): string {
  if (typeof value === 'boolean') return String(value)
  if (typeof value !== 'string') return jsonLine(value)
  return /^[\w./-]+$/.test(value) && !NOT_TEXT.test(value) ? value : jsonLine(value)
}

/** Setzt oder entfernt das Feld in einem Kopf nach `isOwnForm`: seine Zeile und die `- …`-Zeilen darunter. */
function changeLines(text: string, name: string, line: string | undefined): string {
  const { frontmatter = '', body } = splitMarkdown(text)
  const pattern = new RegExp(`^${escapeRegExp(name)}:[^\\n]*(?:\\n[ \\t]*-[ \\t]+[^\\n]*)*\\n?`, 'm')
  const lines = `${frontmatter}\n`
  if (line === undefined) {
    if (!pattern.test(lines)) return text
    const changed = lines.replace(pattern, '').replace(/\n$/, '')
    // `setField` hat vor ein Ticket ohne Frontmatter eine Leerzeile gesetzt.
    return changed.trim() ? `---\n${changed}\n---\n${body}` : body.replace(/^\n/, '')
  }
  const changed = pattern.test(lines)
    ? lines.replace(pattern, () => `${line}\n`).slice(0, -1)
    : [frontmatter, line].filter(Boolean).join('\n')
  return `---\n${changed}\n---\n${body}`
}

/** Setzt oder entfernt das Feld in jedem anderen Kopf; alles außerhalb seiner Zeilen bleibt Zeichen für Zeichen. */
function changeYaml(source: string, name: string, line: string | undefined, value: unknown): string | undefined {
  const before = wholeHead(splitHead(source)?.yaml ?? '')
  const written = before && writeYamlEntry(source, before.head, name, line)
  if (written === undefined || written === source) return written
  const wanted = { ...before!.data, [name]: value }
  if (line === undefined) delete wanted[name]
  return checked(written, wanted)
}

/** Der geschriebene Text, wenn YAML in seinem Kopf genau die Felder `wanted` liest. */
function checked(written: string, wanted: Record<string, unknown>): string | undefined {
  const head = splitHead(written)
  if (!head || JSON.stringify(wholeHead(head.yaml)?.data) !== JSON.stringify(wanted)) return undefined
  // Bleibt weder ein Feld noch ein Kommentar übrig, entfällt der Kopf wie in `changeLines`.
  const isEmpty = !Object.keys(wanted).length && !/[^\s{},]/.test(head.yaml)
  return isEmpty
    ? written.slice(0, written.length - stripBom(written).length) + head.body.replace(/^\r?\n/, '')
    : written
}

/** Ob die Datei überall dasselbe Zeilenende hat; sonst schriebe `edit` auch andere Zeilen um. */
const isUniform = (source: string): boolean => edit(source, (text) => text) === source

/**
 * `after`, die Änderung von `before` am Feld `name`. Steht der Kopf erst jetzt in der eigenen Form und nennt der Text
 * den Status auch, bekommt der Name des Felds Anführungszeichen: So bleibt der Kopf fremd, und jede spätere Änderung
 * zieht die Statuszeile nach. In der eigenen Form ändert `setStatus` nur den Kopf.
 */
export function staysForeign(before: string, after: string, name: string): string {
  if (!isForeign(before) || isForeign(after) || !hasField(after, 'status')) return after
  if (!statusBesideHead(splitMarkdown(normalize(after)).body)) return after
  return after.replace(new RegExp(`^${escapeRegExp(name)}:`, 'm'), `"${name}":`)
}

function changeField(markdown: HeadEdit, name: string, line: string | undefined, value: unknown): HeadEdit {
  if (typeof markdown !== 'string') return markdown
  const { frontmatter } = splitMarkdown(normalize(markdown))
  if (frontmatter === undefined) {
    if (line === undefined) return markdown
    const { bom, eol } = markdownShape.shapeOf(markdown)
    return markdownShape.reshape(`---\n${line}\n---\n\n`, { bom, eol }) + stripBom(markdown)
  }
  const isOwn = isOwnForm(frontmatter)
  const byLines = (): HeadEdit => edit(markdown, (text) => changeLines(text, name, line))
  if (isOwn && isUniform(markdown)) return byLines()
  // Ein Kopf, der nur an CR allein endet, ist nur in der normalisierten Form einer.
  const written = splitHead(markdown) && changeYaml(markdown, name, line, value)
  return written ?? (isOwn ? byLines() : HEAD_REFUSED)
}

/**
 * Setzt ein Feld im Frontmatter oder legt es an. Andere Felder bleiben, wie sie sind.
 * `quoted`: Text immer in Anführungszeichen, etwa `epic: "farm"`. Ein Wahrheitswert steht bloß, etwa `autopilot: true`.
 */
export function setField(
  markdown: HeadEdit,
  name: string,
  value: string | readonly string[] | boolean,
  options: { quoted?: boolean } = {}
): HeadEdit {
  const text = options.quoted && typeof value !== 'boolean' ? jsonLine(value) : yamlValue(value)
  const next = changeField(markdown, name, `${name}: ${text}`, value)
  return typeof markdown === 'string' && typeof next === 'string' ? staysForeign(markdown, next, name) : next
}

/** Entfernt ein Feld aus dem Frontmatter. Bleibt keins übrig, entfällt das Frontmatter. */
export function removeField(markdown: HeadEdit, name: string): HeadEdit {
  return changeField(markdown, name, undefined, undefined)
}

/**
 * Setzt eine Liste, die `change` aus der ganzen bisherigen macht; `undefined` entfernt das Feld, dieselbe Liste lässt
 * den Text, wie er ist. Lässt sich die
 * bisherige nicht ganz lesen, lehnt es ab: Sonst fielen ihre übrigen Einträge weg.
 */
export function editList(markdown: string, name: string, change: (items: string[]) => string[] | undefined): HeadEdit {
  const value = fieldsOf(splitMarkdown(normalize(markdown)).frontmatter)(name)
  if (isRefused(value)) return value
  const items = readList(value)
  const next = change(items)
  if (next === items) return markdown
  return next ? setField(markdown, name, next) : removeField(markdown, name)
}
