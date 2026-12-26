/**
 * Der Kopf (Frontmatter) von Tickets und `spec.md`: Felder lesen, setzen und entfernen (workflow-board/92). Köpfe, wie
 * Minimap sie schreibt (`isOwnForm`: je Feld eine Zeile oder `- …`-Zeilen), gehen Zeile für Zeile. Jeden anderen liest
 * und ändert `yaml`: Geschrieben wird nur, was sich danach mit dem neuen Wert und sonst unverändert liest, sonst
 * lehnt der Schreiber mit `head` ab. Rein, ohne Dateizugriff.
 */
import { isMap, isScalar, isSeq, Scalar } from 'yaml'
import type { Refused } from '../file-problem'
import { splitHead } from '../frontmatter'
import { markdownShape, stripBom, toLf } from '../text-shape'
import { isRecord } from '../util/as-object'
import { readYamlHead } from '../yaml-head'
import { writeYamlEntry } from '../yaml-write'

/** Der Kopf lässt sich nicht sicher ändern, oder ein Wert darin nicht ganz lesen; die Datei bleibt, wie sie ist. */
export type HeadRefused = Refused<'head'>

/**
 * Der neue Text einer Datei oder die Ablehnung. Die Schreiber nehmen beides an und reichen eine Ablehnung durch: So
 * gelten mehrere Felder ganz oder gar nicht.
 */
export type HeadEdit = string | HeadRefused

export const HEAD_REFUSED: HeadRefused = { reason: 'head' }

/** Der Wert eines Felds: Text, wie er in seiner Zeile steht, oder eine Liste aus `- …`-Zeilen. */
type FieldValue = string | string[] | undefined

/** Ohne BOM und mit LF: die Form, in der der Text gelesen und bearbeitet wird. */
export function normalize(text: string): string {
  return toLf(stripBom(text))
}

/** Ändert den Text in normalisierter Form und gibt ihn in der Form der Datei zurück. */
export function edit(markdown: string, change: (text: string) => string): string
export function edit(markdown: HeadEdit, change: (text: string) => string): HeadEdit
export function edit(markdown: HeadEdit, change: (text: string) => string): HeadEdit {
  if (typeof markdown !== 'string') return markdown
  return markdownShape.reshape(change(normalize(markdown)), markdownShape.shapeOf(markdown))
}

export function splitMarkdown(markdown: string): { frontmatter: string | undefined; body: string } {
  const head = splitHead(markdown)
  return head ? { frontmatter: head.yaml, body: head.body } : { frontmatter: undefined, body: markdown }
}

/** Ein einfacher YAML-Wert: mit Anführungszeichen oder ohne. */
export function scalar(value: unknown): string {
  if (typeof value !== 'string' || !value) return ''
  if (value.startsWith('"')) {
    try {
      return String(JSON.parse(value))
    } catch {
      return value
    }
  }
  if (value.startsWith("'") && value.endsWith("'") && value.length > 1) return value.slice(1, -1).replace(/''/g, "'")
  return value
}

export const escapeRegExp = (text: string): string => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

/** Der Wert eines Felds, Zeile für Zeile gelesen; ganz stimmt er nur in einem Kopf nach `isOwnForm`. */
export function frontmatterField(frontmatter: string | undefined, key: string): FieldValue {
  if (frontmatter === undefined) return undefined
  const start = new RegExp(`^${escapeRegExp(key)}:[ \\t]*(.*)$`, 'm').exec(frontmatter)
  if (!start) return undefined
  const inline = (start[1] ?? '').trim()
  if (inline) return inline
  const rest = frontmatter.slice(start.index + start[0].length)
  const list = /^(?:\n[ \t]*-[ \t]+[^\n]+)+/.exec(rest)?.[0]
  return list ? [...list.matchAll(/^[ \t]*-[ \t]+(.+)$/gm)].map((item) => scalar((item[1] ?? '').trim())) : ''
}

/** Eine Liste aus dem Frontmatter: `[a, b]`, JSON oder `- …`-Zeilen. */
export function readList(value: FieldValue): string[] {
  if (Array.isArray(value)) return value.filter(Boolean)
  if (!value) return []
  try {
    const parsed: unknown = JSON.parse(value)
    if (Array.isArray(parsed)) {
      return parsed
        .filter((item): item is string | number => typeof item === 'string' || typeof item === 'number')
        .map(String)
        .filter(Boolean)
    }
  } catch {
    // Auch eine YAML-Liste ohne Anführungszeichen.
  }
  return value
    .replace(/^\[|\]$/g, '')
    .split(',')
    .map((item) => item.trim().replace(/^["']|["']$/g, ''))
    .filter(Boolean)
}

// Die Teile der eigenen Form. Ein Text in "…" ist zugleich JSON, sonst läse `scalar` ihn anders als YAML.
const QUOTED = String.raw`"(?:[^"\\\u0000-\u001f]|\\(?:["\\/bfnrt]|u[0-9a-fA-F]{4}))*"`
const listOf = (item: string): string => String.raw`\[ *(?:${item}(?: *, *${item})*)? *\]`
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
  String.raw`^( *)- +(?:${QUOTED}|'(?:[^']|'')*'|(?!.*(?::(?: |$)|[ \t]#))[\p{L}\p{N}_./~].*)$`,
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

/** Der Wert eines Felds im gelesenen Kopf; `unread` für einen Abschnitt und eine Liste, die nicht nur Texte enthält. */
function nodeValue({ document }: Head, key: string): FieldValue | HeadRefused {
  const { contents } = document
  if (!isMap(contents) || !contents.has(key)) return undefined
  const node: unknown = contents.get(key, true)
  // Ein Feld ohne Wert in Klammern: `{ status }`.
  if (!node) return ''
  if (isScalar(node)) return lineOf(node)
  if (!isSeq(node)) return HEAD_REFUSED
  const items = node.items.map((item) => (isScalar(item) ? item.value : undefined))
  return items.every((item) => typeof item === 'string') ? items : HEAD_REFUSED
}

/** Liest die Felder eines Kopfs: `{ reason }`, wenn der ganze Wert nicht zu lesen ist. */
function fieldsOf(frontmatter: string | undefined): (key: string) => FieldValue | HeadRefused {
  if (frontmatter === undefined || isOwnForm(frontmatter)) return (key) => frontmatterField(frontmatter, key)
  const whole = wholeHead(frontmatter)
  return whole ? (key) => nodeValue(whole.head, key) : () => HEAD_REFUSED
}

/**
 * Liest für die Anzeige die Felder, die Minimap selbst schreibt: ganz, in jeder Form des Kopfs. Lässt sich ein Wert so
 * nicht lesen, gilt seine Zeile.
 */
export function fieldReader(frontmatter: string | undefined): (key: string) => FieldValue {
  const whole = fieldsOf(frontmatter)
  return (key) => {
    const value = whole(key)
    return typeof value === 'object' && 'reason' in value ? frontmatterField(frontmatter, key) : value
  }
}

/** Ob der Kopf das Feld hat, in jeder Form. */
export const hasField = (markdown: string, name: string): boolean =>
  fieldReader(splitMarkdown(normalize(markdown)).frontmatter)(name) !== undefined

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

/** Ob der Kopf in `{ … }` steht. */
export function isBraced(markdown: string): boolean {
  const { frontmatter } = splitMarkdown(normalize(markdown))
  if (frontmatter === undefined || isOwnForm(frontmatter)) return false
  const contents = wholeHead(frontmatter)?.head.document.contents
  return isMap(contents) && !!contents.flow
}

/**
 * JSON in einer Zeile: Die Zeilen- und Absatztrenner U+2028 und U+2029 lässt
 * `JSON.stringify` stehen, der Leser (`frontmatterField`) endet an ihnen die Zeile.
 */
const jsonLine = (value: string | readonly string[]): string =>
  JSON.stringify(value).replace(/[\u2028\u2029]/g, (char) => `\\u${char.charCodeAt(0).toString(16)}`)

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
  return changeField(markdown, name, `${name}: ${text}`, value)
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
  if (typeof value === 'object' && 'reason' in value) return value
  const items = readList(value)
  const next = change(items)
  if (next === items) return markdown
  return next ? setField(markdown, name, next) : removeField(markdown, name)
}
