/**
 * Zuletzt verwendet in der Suche (suche/05, Q4, Q24): Ohne Eingabe stehen unter
 * „Alle“ unter den Schnellaktionen je Kategorie die fünf zuletzt geöffneten
 * Elemente, in der Folge des Klickdummys: Sessions, Tickets, Dateien, Chats; in
 * deren Reitern oben „Zuletzt verwendet“. Sessions, Tickets und Chats sind die
 * Treffer ihrer Quelle, gefunden nach ID: Sie sehen aus und öffnen wie dort. Was
 * die Quelle nicht mehr kennt, fällt still heraus. Aktionen werden gemerkt, aber
 * nicht gezeigt: Oben stehen schon die Schnellaktionen.
 */
import type { RecentItem, RecentKind } from '../../../../shared/recent-items'
import { GROUP_LIMIT, type SearchGroup, type SearchHit, type SourceId } from '../app-search'

/** Die Quellen, deren Treffer „Zuletzt verwendet“ übernimmt. */
type RecentSource = Extract<SourceId, 'sessions' | 'tickets' | 'chats'>

/** Die Treffer einer Quelle ohne Eingabe, wie sie selbst sie zeigt. */
export type RecentHitsOf = (source: RecentSource) => readonly SearchHit[]

/** Die Datei mit ihrem Namen, der Ordner als Kontext; ob es sie gibt, prüft schon der Hauptprozess. */
function fileHit(path: string): SearchHit {
  const cut = path.lastIndexOf('/')
  return {
    id: path,
    source: 'files',
    parts: [{ text: path.slice(cut + 1), match: false }],
    icon: 'file',
    glyph: { file: path.slice(cut + 1) },
    ...(cut > 0 && { context: path.slice(0, cut) }),
    beside: true
  }
}

/** Die Gruppen und welche Arten in sie gehören, in fester Folge. */
const GROUPS: readonly { id: SourceId & SearchGroup['id']; kinds: readonly RecentKind[] }[] = [
  { id: 'sessions', kinds: ['session'] },
  { id: 'tickets', kinds: ['ticket', 'feature'] },
  { id: 'files', kinds: ['file'] },
  { id: 'chats', kinds: ['chat'] }
]

/** Quelle und ID des Treffers, wie die Quelle ihn nennt (Tickets: `ticket:<pfad>`, `feature:<id>`). */
function hitKey(item: RecentItem): { source: RecentSource; id: string } | undefined {
  if (item.kind === 'session') return { source: 'sessions', id: item.id }
  if (item.kind === 'ticket' || item.kind === 'feature') return { source: 'tickets', id: `${item.kind}:${item.id}` }
  if (item.kind === 'chat') return { source: 'chats', id: item.id }
  return undefined
}

/** Je Kategorie die fünf zuletzt geöffneten, die es noch gibt; das Neueste zuerst. */
export function recentGroups(items: readonly RecentItem[], hitsOf: RecentHitsOf): SearchGroup[] {
  const known = new Map<RecentSource, ReadonlyMap<string, SearchHit>>()
  const hitOf = (item: RecentItem): SearchHit | undefined => {
    if (item.kind === 'file') return fileHit(item.id)
    const key = hitKey(item)
    if (!key) return undefined
    let byId = known.get(key.source)
    if (!byId) {
      byId = new Map(hitsOf(key.source).map((hit) => [hit.id, hit]))
      known.set(key.source, byId)
    }
    return byId.get(key.id)
  }
  const newest = [...items].sort((a, b) => b.openedAt - a.openedAt)
  return GROUPS.flatMap(({ id, kinds }) => {
    const hits: SearchHit[] = []
    for (const item of newest) {
      if (hits.length >= GROUP_LIMIT) break
      const hit = kinds.includes(item.kind) ? hitOf(item) : undefined
      if (hit) hits.push(hit)
    }
    return hits.length ? [{ id, hits }] : []
  })
}

/** Was ein über die Suche geöffneter Treffer als zuletzt verwendet zählt, wo kein Store es selbst meldet. */
export function openedViaSearch(hit: Pick<SearchHit, 'source' | 'id'>): { kind: RecentKind; id: string } | undefined {
  // Chats zählt „Chat öffnen“ selbst (`use-recent-opens.ts`), auch außerhalb der Suche.
  return hit.source === 'actions' ? { kind: 'action', id: hit.id } : undefined
}
