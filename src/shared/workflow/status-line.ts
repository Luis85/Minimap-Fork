/**
 * Die Statuszeile `**Status:** …` im Text eines Tickets oder einer `spec.md`: finden und ändern, ohne Text des Nutzers
 * zu löschen (workflow-board/92). Welche Zeile eine ist, entscheiden Leser und Schreiber hier.
 */
import { triageStatuses } from './model'
import { ticketPart } from './ticket-body'
import { statusLineWord } from './ticket-names'

/** Was hinter `**Status:**` steht, und wo es beginnt. */
export interface StatusLine {
  at: number
  value: string
}

/** Die Status, die Minimap selbst schreibt: am Ticket und in `spec.md`. */
const WRITTEN: ReadonlySet<string> = new Set([...triageStatuses, 'archived', 'active', 'sunset'])

const isKnown = ({ value }: StatusLine): boolean => WRITTEN.has(statusLineWord(value))

/** Das erste Wort samt Formatierung davor. Es beginnt nicht mit `_`, sonst suchte der Ausdruck in `____` quadratisch. */
const FIRST_WORD = /^[`*_]*([\p{L}\p{N}-][\p{L}\p{N}_-]*)?/u

/** Ein Satz statt eines Statusworts: Hinter dem ersten Wort geht gleich das nächste weiter, oder es beginnt mit keinem. */
function isSentence({ value }: StatusLine): boolean {
  const [start, word] = FIRST_WORD.exec(value)!
  return word ? /^[`*]*[,;.:!?]?[ \t]+[\p{L}\p{N}]/u.test(value.slice(start.length)) : value !== ''
}

function* linesOf(part: string, body: string): Generator<StatusLine> {
  for (const found of part.matchAll(/^((?:\*\*)?Status:(?:\*\*)?[ \t]*)[^\n]*/gim)) {
    const at = found.index + found[1]!.length
    yield { at, value: body.slice(at, found.index + found[0].length) }
  }
}

/**
 * Die Zeilen, aus denen der Status kommt, wenn der Kopf keinen nennt: mit einem Wort, das Minimap schreibt, oder einem
 * fremden, das allein oder vor einer Notiz steht. „Status: Die Datenbank ist migriert“ ist Text.
 */
function* sourcesOf(body: string): Generator<StatusLine> {
  for (const line of linesOf(ticketPart(body), body)) if (isKnown(line) || !isSentence(line)) yield line
}

/** Die Zeile, in die ein neuer Status kommt, auch eine leere. */
export const statusSource = (body: string): StatusLine | undefined => sourcesOf(body).next().value ?? undefined

/** Der Status aus dem Text; eine leere Zeile nennt keinen. */
export function statusInText(body: string): string {
  for (const { value } of sourcesOf(body)) if (value) return value.trim()
  return ''
}

/**
 * Die Statuszeile neben einem Status im Kopf: nur vor der ersten Überschrift unter dem Titel und nur mit einem Wort,
 * das Minimap schreibt. Alles andere ist dort Text des Nutzers.
 */
export function statusBesideHead(body: string): StatusLine | undefined {
  const part = ticketPart(body)
  const title = /^#{1,6}[ \t]/m.exec(part)
  const start = title && title[0].length === 2 ? title.index + 2 : 0
  const next = /^#{1,6}[ \t]/m.exec(part.slice(start))
  for (const line of linesOf(next ? part.slice(0, start + next.index) : part, body)) if (isKnown(line)) return line
  return undefined
}

/** Der Text mit einem neuen Wert in der Statuszeile. */
export const withStatusValue = (body: string, { at, value }: StatusLine, next: string): string =>
  body.slice(0, at) + next + body.slice(at + value.length)

/** Was hinter dem Statuswort steht, etwa „ — wartet auf einen Mac“. */
export const statusNote = (value: string): string =>
  /^[`*_]*[\w-]+[`*_]*(.*)$/s.exec(value.trim())?.[1]?.trimEnd() ?? ''

/** Der Text, in dem die Statuszeile neben dem Kopf dasselbe Wort nennt wie `status`; nur das Wort wechselt. */
export function withStatusWord(body: string, status: string): string {
  const line = statusBesideHead(body)
  const word = statusLineWord(status)
  return line && word ? withStatusValue(body, line, line.value.replace(/[\w-]+/, word)) : body
}
