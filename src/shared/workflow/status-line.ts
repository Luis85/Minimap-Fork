/**
 * Die Statuszeile `**Status:** …` im Text eines Tickets oder einer `spec.md`: finden und ändern, ohne Text des Nutzers
 * zu löschen (workflow-board/92). Welche Zeile eine ist, entscheiden Leser und Schreiber hier.
 */
import { triageStatuses } from './model'
import { ticketPart } from './ticket-body'
import { statusLineWord, statusParts } from './ticket-names'

/** Was hinter `**Status:**` steht, ohne Leerraum am Ende der Zeile, und wo es beginnt. */
interface StatusLine {
  at: number
  value: string
}

/** Die Status, die Minimap selbst schreibt: am Ticket und in `spec.md`. */
const WRITTEN: ReadonlySet<string> = new Set([...triageStatuses, 'archived', 'active', 'sunset'])

const isKnown = ({ value }: StatusLine): boolean => WRITTEN.has(statusLineWord(value))

/**
 * Ein Satz statt eines Statusworts: Auf das erste Wort folgt ohne Trennung (Satzzeichen, Klammer, Strich, Zahl) das
 * nächste, auch eines in Anführungszeichen, oder es beginnt mit keinem.
 */
function isSentence({ value }: StatusLine): boolean {
  const { word, rest } = statusParts(value)
  return word ? /^\s*["'`*_„“”«»‚‘’]*\p{L}/u.test(rest) : value !== ''
}

const STATUS_LINE = /^((?:\*\*)?Status:(?:\*\*)?[ \t]*)[^\n]*/gim
const REASON_LINE = /^((?:\*\*)?Sunset reason:(?:\*\*)?[ \t]*)[^\n]*/gim

/** Alle Zeilen `Status:` in `part`, dem Text nach `ticketPart`; was dort steht, kommt aus `body`. */
function* linesOf(part: string, body: string, label = STATUS_LINE): Generator<StatusLine> {
  for (const found of part.matchAll(label)) {
    const at = found.index + found[1]!.length
    yield { at, value: body.slice(at, found.index + found[0].length).trimEnd() }
  }
}

/**
 * Ob eine Stelle zum Anfang gehört, wo die Statuszeile steht: vor jeder Überschrift oder zwischen dem Titel (`# …`) und
 * der nächsten. Alles andere liegt in einem Abschnitt.
 */
function startOf(part: string): (at: number) => boolean {
  const next = (from: number): number => {
    const found = /^#{1,6}[ \t]/m.exec(part.slice(from))
    return found ? from + found.index : part.length
  }
  const first = next(0)
  const title = /^#[ \t]/m.exec(part)?.index ?? part.length
  // Hinter der Raute, sonst fände die Suche den Titel selbst.
  const end = next(title + 1)
  return (at) => at < first || (at > title && at < end)
}

/** Die Zeilen `Status:` am Anfang. */
function* startLines(body: string, label = STATUS_LINE): Generator<StatusLine> {
  const part = ticketPart(body)
  const isInStart = startOf(part)
  for (const line of linesOf(part, body, label)) if (isInStart(line.at)) yield line
}

/**
 * Die Zeilen, aus denen der Status kommt, wenn der Kopf keinen nennt: mit einem Wort, das Minimap schreibt, oder einem
 * fremden, das allein oder vor einer Notiz steht. „Status: Die Datenbank ist migriert“ ist Text. Auch in einem Abschnitt:
 * Ältere Tickets tragen ihre Statuszeile erst dort.
 */
function* sourcesOf(body: string): Generator<StatusLine> {
  for (const line of linesOf(ticketPart(body), body)) if (isKnown(line) || !isSentence(line)) yield line
}

/** Die Zeile, in die ein neuer Status kommt, auch eine leere. */
export const statusSource = (body: string): StatusLine | undefined => sourcesOf(body).next().value ?? undefined

/** Der Status aus dem Text; eine leere Zeile nennt keinen. */
export function statusInText(body: string): string {
  for (const { value } of sourcesOf(body)) if (value) return value
  return ''
}

/**
 * Die Statuszeile neben einem Status im Kopf: am Anfang (`startOf`) und nur mit einem Wort, das Minimap
 * schreibt. Alles andere ist dort Text des Nutzers.
 */
export function statusBesideHead(body: string): StatusLine | undefined {
  for (const line of startLines(body)) if (isKnown(line)) return line
  return undefined
}

/** Der Text mit einem neuen Wert in der Statuszeile. */
export const withStatusValue = (body: string, { at, value }: StatusLine, next: string): string =>
  body.slice(0, at) + next + body.slice(at + value.length)

/** Der Text ohne Statuszeile mit einer neuen: unter dem Titel, sonst am Anfang. */
export function withNewStatusLine(body: string, status: string): string {
  // Eine Überschrift in einem Code-Block zählt nicht: Dort läse der Leser die Zeile nicht.
  const heading = /^#[ \t]+[^\n]*\n/m.exec(ticketPart(body))
  const at = heading ? heading.index + heading[0].length : 0
  return body.slice(0, at) + `\n**Status:** ${status}\n` + (heading ? '' : '\n') + body.slice(at)
}

/**
 * Nimmt zurück, was `withNewStatusLine` neben einen Satz mit „Status:“ setzte: Vorher nannte der Text keinen Status, und
 * hinter der Zeile steht keine Notiz. Alles andere bleibt, wie es ist.
 */
export function withoutNewStatusLine(body: string): string {
  const line = statusSource(body)
  if (!line || statusNote(line.value)) return body
  const start = body.lastIndexOf('\n', line.at) + 1
  for (const length of [1, 2]) {
    const rest = body.slice(0, Math.max(start - 1, 0)) + body.slice(line.at + line.value.length + length)
    if (withNewStatusLine(rest, line.value) === body && !statusSource(rest) && hasSentence(rest)) return rest
  }
  // Oder der Status kam in eine leere Zeile hinter dem Satz.
  return hasSentence(body.slice(0, line.at)) ? withStatusValue(body, line, '') : body
}

function hasSentence(body: string): boolean {
  for (const { value } of linesOf(ticketPart(body), body)) if (value) return true
  return false
}

/** Was hinter dem Statuswort steht, etwa „ — wartet auf einen Mac“. */
export function statusNote(value: string): string {
  const { word, rest } = statusParts(value.trim())
  return word && rest.trimEnd()
}

/** Der Text, in dem die Statuszeile neben dem Kopf dasselbe Wort nennt wie `status`; nur das Wort wechselt. */
export function withStatusWord(body: string, status: string): string {
  const line = statusBesideHead(body)
  const word = statusLineWord(status)
  if (!line || !word) return body
  const { before, word: old } = statusParts(line.value)
  return withStatusValue(body, { at: line.at + before.length, value: old }, word)
}

/** Der Grund des Einstellens aus dem Text; in einem Abschnitt ist die Zeile Text des Nutzers. */
export function sunsetReasonInText(body: string): string {
  for (const { value } of startLines(body, REASON_LINE)) if (value) return value
  return ''
}

/** Der Text mit diesem Grund in der Zeile direkt unter der Statuszeile, der einen, die Minimap schreibt; leer ohne sie. */
export function withSunsetReason(body: string, reason = ''): string {
  const status = statusSource(body)
  if (!status) return body
  const next = body.indexOf('\n', status.at)
  const end = next < 0 ? body.length : next
  const rest = body.slice(end).replace(/^\n(?:\*\*)?Sunset reason:[^\n]*/i, '')
  return body.slice(0, end) + (reason && `\n**Sunset reason:** ${reason}`) + rest
}
