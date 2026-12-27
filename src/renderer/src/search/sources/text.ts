/**
 * Die Quelle „Text“ (suche/06, Q17, Q22, Q23): Fundstellen in den Dateien des
 * offenen Ordners, gefunden von ripgrep im Hauptprozess. Sie fragt erst ab zwei
 * Zeichen und nach einer kurzen Pause; jede neue Eingabe bricht die Suche ab.
 * Die Treffer kommen gestreamt, je Datei gruppiert, Tickets mit Nummer und Titel.
 */
import {
  TEXT_SEARCH_LIMITS,
  type TextLineMatch,
  type TextRange,
  type TextSearchFailure
} from '../../../../shared/text-search'
import type { HitGroup, OpenMode, SearchHit, SearchProgress, SearchSource } from '../app-search'
import { visibleName } from '../../../../shared/search/visible-name'
import type { TextPart } from '../../../../shared/search/match'

/** So lange wartet die Quelle nach der letzten Eingabe. */
export const TEXT_DELAY_MS = 150
/** So viel steht im Ausschnitt höchstens vor der ersten Fundstelle. */
const LEAD = 40

/** Wie eine Textsuche im Hauptprozess endete. */
interface TextRunEnd {
  failure?: TextSearchFailure | undefined
  /** Es gab mehr als `TEXT_SEARCH_LIMITS.total` Zeilen; der Rest fehlt. */
  truncated?: boolean | undefined
}

/** Ein Ticket, das die Quelle zu einem Pfad kennt. */
interface TextTicket {
  number: string
  title: string
  /** Der Name des Features, rechts im Kopf. */
  feature: string
}

/** Was die Quelle vom Board und vom Hauptbereich braucht; erst bei der ersten Suche geladen. */
export interface TextLinks {
  /** Das Ticket zum Pfad, wenn er eines des Boards ist. */
  ticketOf(path: string): TextTicket | undefined
  /** Öffnet die Datei an der Zeile, hier oder daneben. */
  showFile(path: string, target: { line: number; column: number }, mode: OpenMode): void
  openTicket(path: string): void
}

export interface TextSourceInput {
  /** Startet die Suche im Hauptprozess; `found` bekommt die Zeilen in Stücken. */
  run(query: string, signal: AbortSignal, found: (matches: readonly TextLineMatch[]) => void): Promise<TextRunEnd>
  /**
   * Lädt Board und Hauptbereich nach: Die Suche auf der Startseite braucht sie
   * nicht, und ihr Teil der Oberfläche bleibt so klein.
   */
  links(): Promise<TextLinks>
}

/** Wartet `ms`, außer die Eingabe ändert sich vorher: dann `false`. */
export function pause(ms: number, signal: AbortSignal): Promise<boolean> {
  return new Promise((resolve) => {
    if (signal.aborted) return resolve(false)
    const timer = setTimeout(() => {
      signal.removeEventListener('abort', stop)
      resolve(true)
    }, ms)
    const stop = (): void => {
      clearTimeout(timer)
      resolve(false)
    }
    signal.addEventListener('abort', stop, { once: true })
  })
}

/**
 * Der Ausschnitt einer Zeile (Q22): ab einer Wortgrenze kurz vor der ersten
 * Fundstelle, mit „…“ vorn, wenn etwas fehlt; die Fundstellen markiert.
 */
export function snippetParts({ text, ranges }: Pick<TextLineMatch, 'text' | 'ranges'>): TextPart[] {
  const first = ranges[0]?.start ?? 0
  let from = Math.max(0, first - LEAD)
  if (from > 0) {
    const space = text.indexOf(' ', from)
    if (space >= 0 && space < first) from = space + 1
  }
  const lead: TextPart[] = from > 0 ? [{ text: '…', match: false }] : []
  return [...lead, ...markedRanges(text.slice(0, text.trimEnd().length), ranges, from)]
}

/** Der Text ab `from` in Stücken, die Stellen in `ranges` markiert. */
export function markedRanges(text: string, ranges: readonly TextRange[], from = 0): TextPart[] {
  const parts: TextPart[] = []
  let at = from
  for (const { start, end } of ranges) {
    if (start < at) continue
    if (start > at) parts.push({ text: text.slice(at, start), match: false })
    parts.push({ text: text.slice(start, end), match: true })
    at = end
  }
  if (at < text.length) parts.push({ text: text.slice(at), match: false })
  return parts.filter(({ text: piece }) => piece.length)
}

/** Der Kopf einer Datei, Name und Ordner wie unter „Dateien“: Dateinamen sind nicht vertrauenswürdig. */
function fileHead(path: string): HitGroup {
  const slash = path.lastIndexOf('/')
  const name = path.slice(slash + 1)
  return {
    key: path,
    parts: [{ text: visibleName(name), match: false }],
    icon: 'file',
    glyph: { file: name },
    ...(slash > 0 && { context: visibleName(path.slice(0, slash)) })
  }
}

function ticketHead(path: string, { number, title, feature }: TextTicket): HitGroup {
  return { key: path, parts: [{ text: `#${number} ${title}`, match: false }], icon: 'ticket', context: feature }
}

export function textSource(input: TextSourceInput): SearchSource {
  let loaded: Promise<TextLinks> | undefined
  const links = (): Promise<TextLinks> => (loaded ??= input.links())

  function hitOf({ ticketOf }: TextLinks, match: TextLineMatch): SearchHit {
    const ticket = ticketOf(match.path)
    return {
      id: `${match.path}:${match.line}:${match.column}`,
      source: 'text',
      parts: snippetParts(match),
      icon: 'file',
      line: match.line,
      group: ticket ? ticketHead(match.path, ticket) : fileHead(match.path),
      place: { kind: 'file', path: match.path, line: match.line, column: match.column },
      // Tickets öffnen in den Ticket-Details, nicht daneben.
      beside: !ticket
    }
  }

  async function search(query: string, signal: AbortSignal, progress?: SearchProgress): Promise<SearchHit[]> {
    if (query.length < TEXT_SEARCH_LIMITS.queryMinimum) return []
    if (!(await pause(TEXT_DELAY_MS, signal))) return []
    const linked = await links()
    if (signal.aborted) return []
    const hits: SearchHit[] = []
    const end = await input.run(query.slice(0, TEXT_SEARCH_LIMITS.queryLength), signal, (matches) => {
      hits.push(...matches.map((match) => hitOf(linked, match)))
      progress?.partial([...hits])
    })
    if (end.failure && !signal.aborted) progress?.failed(end.failure)
    if (end.truncated && !signal.aborted) progress?.truncated?.()
    return hits
  }

  return {
    id: 'text',
    search,
    open({ place }, mode) {
      if (place?.kind !== 'file') return
      // Geladen ist schon: Ein Treffer kommt erst nach `links`.
      void links().then(({ ticketOf, openTicket, showFile }) => {
        if (ticketOf(place.path)) openTicket(place.path)
        else showFile(place.path, { line: place.line, column: place.column }, mode)
      })
    }
  }
}
