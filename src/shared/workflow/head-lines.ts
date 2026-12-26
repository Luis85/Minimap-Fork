/**
 * Der Kopf von Markdown-Dateien Zeile für Zeile: Felder und Listen lesen, wie Minimap sie schreibt, und der Text ohne
 * BOM und mit LF. Bewusst ohne `yaml`: Diese Datei erreichen auch der Vertrag und damit der Preload, in dessen Sandbox
 * es das Paket nicht gibt (`tests/lint/pakete-im-preload.test.ts`). Jede Form liest und ändert `head.ts`.
 */
import type { Refused } from '../file-problem'
import { splitHead } from '../frontmatter'
import { markdownShape, stripBom, toLf } from '../text-shape'

/** Der Kopf lässt sich nicht sicher ändern, oder ein Wert darin nicht ganz lesen; die Datei bleibt, wie sie ist. */
export type HeadRefused = Refused<'head'>

/**
 * Der neue Text einer Datei oder die Ablehnung. Die Schreiber nehmen beides an und reichen eine Ablehnung durch: So
 * gelten mehrere Felder ganz oder gar nicht.
 */
export type HeadEdit = string | HeadRefused

/** Der Wert eines Felds: Text, wie er in seiner Zeile steht, oder eine Liste aus `- …`-Zeilen. */
export type FieldValue = string | string[] | undefined

/** Ohne BOM und mit LF: die Form, in der der Text gelesen und bearbeitet wird. */
export function normalize(text: string): string {
  return toLf(stripBom(text))
}

/** Ob die Datei überall dasselbe Zeilenende hat; sonst schriebe `reshape` auch die Zeilen um, die niemand geändert hat. */
export const isUniform = (source: string): boolean =>
  markdownShape.reshape(normalize(source), markdownShape.shapeOf(source)) === source

/** Wie viele Zeichen beide Texte am Anfang gemeinsam haben, höchstens `limit`; mit `isEnd` am Ende. */
function sharedLength(a: string, b: string, limit: number, isEnd = false): number {
  let length = 0
  const at = (text: string): string | undefined => text[isEnd ? text.length - 1 - length : length]
  while (length < limit && at(a) === at(b)) length++
  return length
}

/** Die ersten `length` Zeichen der normalisierten Form, wie sie in der Datei stehen: CRLF zählt als eines. */
function rawLength(source: string, length: number): number {
  let at = source.length - stripBom(source).length
  for (let count = 0; count < length; count++) at += source.startsWith('\r\n', at) ? 2 : 1
  return at
}

/** Setzt in eine Datei mit gemischten Zeilenenden nur die Stelle ein, an der `after` von `before` abweicht. */
function splice(source: string, before: string, after: string): string {
  const shortest = Math.min(before.length, after.length)
  const start = sharedLength(before, after, shortest)
  const end = sharedLength(before, after, shortest - start, true)
  const { eol } = markdownShape.shapeOf(source)
  const middle = markdownShape.reshape(after.slice(start, after.length - end), { bom: false, eol })
  const written =
    source.slice(0, rawLength(source, start)) + middle + source.slice(rawLength(source, before.length - end))
  // Ein einzelnes CR neben einem eingesetzten LF läse sich als ein Zeilenende statt zweier.
  return normalize(written) === after ? written : markdownShape.reshape(after, markdownShape.shapeOf(source))
}

/** Ändert den Text in normalisierter Form und gibt ihn in der Form der Datei zurück; gemischte Zeilenenden bleiben. */
export function edit(markdown: string, change: (text: string) => string): string
export function edit(markdown: HeadEdit, change: (text: string) => string): HeadEdit
export function edit(markdown: HeadEdit, change: (text: string) => string): HeadEdit {
  if (typeof markdown !== 'string') return markdown
  const before = normalize(markdown)
  const after = change(before)
  return isUniform(markdown)
    ? markdownShape.reshape(after, markdownShape.shapeOf(markdown))
    : splice(markdown, before, after)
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

/** Der Wert eines Felds, Zeile für Zeile gelesen; ganz stimmt er nur in einem Kopf mit je einer Zeile pro Feld. */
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
