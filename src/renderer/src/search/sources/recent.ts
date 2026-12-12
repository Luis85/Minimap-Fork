/**
 * Zuletzt verwendet in der Suche (suche/05, Q4, Q24): Ohne Eingabe unter „Alle“
 * stehen unter den Schnellaktionen je Kategorie die fünf zuletzt geöffneten
 * Elemente, in der Folge des Klickdummys: Sessions, Tickets, Dateien, Chats.
 * Jeder Eintrag wird gegen die lebenden Daten aufgelöst (`RecentLookup`); was es
 * nicht mehr gibt, fällt still heraus. Aktionen werden gemerkt, aber nicht
 * gezeigt: Oben stehen schon die Schnellaktionen.
 *
 * Die Abbildung „Eintrag → Treffer“ steht hier, bis die Quellen der Kategorien
 * (suche/03, 04) ihre eigene teilen; dann ruft `recentGroups` deren `hitOf`.
 */
import type { RecentItem, RecentKind } from '../../../../shared/recent-items'
import { GROUP_LIMIT, type OpenMode, type SearchGroup, type SearchHit } from '../app-search'

/** Was die Suche über eine Session wissen muss; `undefined`, wenn es sie nicht mehr gibt. */
export interface RecentSession {
  title: string
  /** Die Klasse des Status für den Punkt. */
  dot?: string | undefined
  word?: string | undefined
  tone?: string | undefined
  /** Archiviert oder beendet. */
  faded: boolean
}

export interface RecentLookup {
  session(id: string): RecentSession | undefined
  /** Ein Ticket nach seinem Pfad: Titel, Feature als Kontext, geschlossen. */
  ticket(path: string): { title: string; context?: string | undefined; faded: boolean } | undefined
  feature(id: string): { title: string } | undefined
  chat(id: string): { title: string; faded: boolean } | undefined
}

/** Was ein Treffer aus „Zuletzt verwendet“ öffnet; die Art steckt in Quelle und ID. */
export interface RecentOpeners {
  session(id: string, mode: OpenMode): void
  ticket(path: string): void
  feature(id: string): void
  file(path: string, mode: OpenMode): void
  chat(id: string): void
}

/** Ein Feature steht unter „Tickets“ (Q12); seine ID unterscheidet es von einem Ticketpfad. */
const FEATURE = 'feature:'

const plain = (text: string): SearchHit['parts'] => [{ text, match: false }]

function sessionHit(id: string, lookup: RecentLookup): SearchHit | undefined {
  const session = lookup.session(id)
  if (!session) return undefined
  return {
    id,
    source: 'sessions',
    parts: plain(session.title),
    icon: 'terminal',
    ...(session.dot && { glyph: { dot: session.dot } }),
    ...(session.word && { status: { word: session.word, tone: session.tone ?? '' } }),
    beside: true,
    faded: session.faded
  }
}

function ticketHit(item: RecentItem, lookup: RecentLookup): SearchHit | undefined {
  if (item.kind === 'feature') {
    const feature = lookup.feature(item.id)
    return feature && { id: FEATURE + item.id, source: 'tickets', parts: plain(feature.title), icon: 'board' }
  }
  const ticket = lookup.ticket(item.id)
  return (
    ticket && {
      id: item.id,
      source: 'tickets',
      parts: plain(ticket.title),
      icon: 'ticket',
      context: ticket.context,
      faded: ticket.faded
    }
  )
}

/** Die Datei mit ihrem Namen, der Ordner als Kontext; ob es sie gibt, prüft schon der Hauptprozess. */
function fileHit(path: string): SearchHit {
  const cut = path.lastIndexOf('/')
  return {
    id: path,
    source: 'files',
    parts: plain(path.slice(cut + 1)),
    icon: 'file',
    glyph: { file: path.slice(cut + 1) },
    ...(cut > 0 && { context: path.slice(0, cut) }),
    beside: true
  }
}

function chatHit(id: string, lookup: RecentLookup): SearchHit | undefined {
  const chat = lookup.chat(id)
  return chat && { id, source: 'chats', parts: plain(chat.title), icon: 'chat', faded: chat.faded }
}

/** Die Gruppen und welche Arten in sie gehören, in fester Folge. */
const GROUPS: readonly { id: SearchGroup['id']; kinds: readonly RecentKind[] }[] = [
  { id: 'sessions', kinds: ['session'] },
  { id: 'tickets', kinds: ['ticket', 'feature'] },
  { id: 'files', kinds: ['file'] },
  { id: 'chats', kinds: ['chat'] }
]

function hitOf(item: RecentItem, lookup: RecentLookup): SearchHit | undefined {
  if (item.kind === 'session') return sessionHit(item.id, lookup)
  if (item.kind === 'ticket' || item.kind === 'feature') return ticketHit(item, lookup)
  if (item.kind === 'file') return fileHit(item.id)
  if (item.kind === 'chat') return chatHit(item.id, lookup)
  return undefined
}

/** Je Kategorie die fünf zuletzt geöffneten, die es noch gibt; das Neueste zuerst. */
export function recentGroups(items: readonly RecentItem[], lookup: RecentLookup): SearchGroup[] {
  const newest = [...items].sort((a, b) => b.openedAt - a.openedAt)
  return GROUPS.flatMap(({ id, kinds }) => {
    const hits: SearchHit[] = []
    for (const item of newest) {
      if (hits.length >= GROUP_LIMIT) break
      const hit = kinds.includes(item.kind) ? hitOf(item, lookup) : undefined
      if (hit) hits.push(hit)
    }
    return hits.length ? [{ id, hits }] : []
  })
}

/** Öffnet einen Treffer aus `recentGroups` wie ein Klick auf das Element (Q19). */
export function openRecent(hit: SearchHit, mode: OpenMode, open: RecentOpeners): void {
  if (hit.source === 'sessions') open.session(hit.id, mode)
  else if (hit.source === 'files') open.file(hit.id, mode)
  else if (hit.source === 'chats') open.chat(hit.id)
  else if (hit.source === 'tickets') {
    if (hit.id.startsWith(FEATURE)) open.feature(hit.id.slice(FEATURE.length))
    else open.ticket(hit.id)
  }
}

/** Was ein über die Suche geöffneter Treffer als zuletzt verwendet zählt, wo kein Store es selbst meldet. */
export function openedViaSearch(hit: Pick<SearchHit, 'source' | 'id'>): { kind: RecentKind; id: string } | undefined {
  // Chats zählt „Chat öffnen“ selbst (`use-recent-opens.ts`), auch außerhalb der Suche.
  return hit.source === 'actions' ? { kind: 'action', id: hit.id } : undefined
}
