/**
 * Die eine Fassung einer Ansicht als Text (agenten-zugriff/05): das Zitat, das der Composer dem Auftrag
 * mitgibt, und später `text` von `view.show` (Ticket 08). Die Wörter kommen als Angabe, damit Oberfläche
 * und Hauptprozess dieselbe Funktion nehmen. Rein.
 */
import type { Messages } from '../i18n'
import { sessionStatuses } from '../session'
import type { SessionStatusWord, ViewSubject } from './view'

type PageWords = Messages['sidebar']['pageContext']
/** Die Art der Seite für Chip und Schnellaktionen. */
type PageKind = keyof PageWords['pages']

export interface ViewWords {
  page: PageWords
  status: Pick<Messages['status'], 'session' | 'sessionCount'>
}

/** Höchstlänge des Textes, wie ein Zitat im Composer. */
const MAX_VIEW_TEXT = 4096

/** Die Art der Seite: einfache Seiten heißen „Seite“, nur „Workflows“ hat ein eigenes Wort. */
export function pageKindOf(subject: ViewSubject): PageKind {
  if (subject.kind !== 'page') return subject.kind
  return subject.page === 'workflows' ? 'workflows' : 'page'
}

/** Was die Seite zeigt, kurz: Datei, Session, Feature, Name der Seite. */
function subjectName(subject: ViewSubject): string | undefined {
  switch (subject.kind) {
    case 'file':
    case 'diff':
      return subject.entry
    case 'session':
    case 'shell':
    case 'run':
      return subject.title || undefined
    case 'board':
      return subject.feature || undefined
    case 'features':
      return subject.epic
    case 'review':
    case 'worktree':
      return subject.path ?? undefined
    case 'page':
      return subject.page === 'workflows' ? undefined : subject.page
    case 'grid':
      return undefined
  }
}

/** Kurz für den Chip: Art der Seite und was sie zeigt. */
export function subjectLabel(subject: ViewSubject, words: PageWords): string {
  const page = words.pages[pageKindOf(subject)]
  const name = subjectName(subject)
  return name ? page + ' · ' + name : page
}

function statusWord(status: SessionStatusWord, words: ViewWords): string {
  return status === 'unknown' ? words.page.facts.unknownStatus : words.status.session[status]
}

function countsLine(counts: { [K in SessionStatusWord]?: number | undefined }, words: ViewWords): string | undefined {
  const parts: string[] = []
  for (const status of sessionStatuses) {
    const count = counts[status]
    if (count) parts.push(`${count} ${words.status.sessionCount[status](count)}`)
  }
  if (counts.unknown) parts.push(`${counts.unknown} ${words.page.facts.unknownStatus}`)
  return parts.length > 0 ? parts.join(' · ') : undefined
}

/** Die Zeilen unter der Seite: Zeile und Auswahl, Status, Ticket und Filter, Zahl je Status. */
function subjectFacts(subject: ViewSubject, words: ViewWords): string[] {
  const facts = words.page.facts
  switch (subject.kind) {
    case 'file':
      return [
        ...(subject.line === undefined ? [] : [facts.line(subject.line)]),
        ...(subject.selection ? [facts.selection(subject.selection.from, subject.selection.to)] : [])
      ]
    case 'diff':
      return [facts.base[subject.base]]
    case 'session':
      return [facts.status(statusWord(subject.status, words))]
    case 'board':
      return [
        ...(subject.ticket ? [facts.ticket(subject.ticket)] : []),
        ...(subject.filter ? [facts.filter(subject.filter)] : [])
      ]
    case 'grid': {
      const line = countsLine(subject.counts, words)
      return line ? [line] : []
    }
    case 'shell':
    case 'run':
    case 'features':
    case 'review':
    case 'worktree':
    case 'page':
      return []
  }
}

/** Der Text der Ansicht: Kopf, Seite, ihre Zeilen, dann je weiteres Feld eine Zeile; höchstens 4096 Zeichen. */
export function viewText(subject: ViewSubject, panes: readonly ViewSubject[], words: ViewWords): string {
  const lines = [
    words.page.heading,
    subjectLabel(subject, words.page),
    ...subjectFacts(subject, words),
    ...panes.map((pane) => words.page.facts.beside(subjectLabel(pane, words.page)))
  ]
  return lines.join('\n').slice(0, MAX_VIEW_TEXT)
}
