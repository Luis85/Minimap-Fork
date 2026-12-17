/**
 * Was die Übersicht der Whiteboards zeigt (whiteboards/03, Spec Entscheidung 2): Suche und
 * Ansicht wirken zusammen. Die Ansicht trägt dieselben Schlüssel wie die persönliche
 * Priorisierung (`views` der Bibliothek): `all`, `ungrouped`, später eine Gruppen-ID
 * (whiteboards/04). Bis dahin gibt es nur „Alle“ und „Ohne Gruppe“ (Umsetzung, Entscheidung 4).
 * Archivierte Boards stehen in keiner dieser Ansichten.
 */

/** Die Ansichten der Übersicht bis whiteboards/04. */
export const OVERVIEW_VIEWS = ['all', 'ungrouped'] as const

export type OverviewView = (typeof OVERVIEW_VIEWS)[number]

/** Was die Übersicht von einem Board wissen muss. */
interface FilterableBoard {
  name: string
  archived: boolean
  group?: string | undefined
}

export interface OverviewFilter {
  query: string
  view: OverviewView
}

/**
 * Was die Übersicht zeigt: Kacheln, keine Boards im Bereich (`empty`) oder Boards, von denen
 * Suche und Ansicht keines übrig lassen (`noMatch`). So bleiben beide Fälle unterscheidbar.
 */
export type OverviewResult<B> = { kind: 'boards'; boards: B[] } | { kind: 'empty' } | { kind: 'noMatch' }

const inView = (board: FilterableBoard, view: OverviewView): boolean => view === 'all' || board.group === undefined

/** Trifft der Name die Suche? Groß- und Kleinschreibung zählt nicht, Leerraum am Rand auch nicht. */
export function matchesQuery(name: string, query: string): boolean {
  const wanted = query.trim().toLocaleLowerCase()
  return wanted === '' || name.toLocaleLowerCase().includes(wanted)
}

/** Die Boards der Ansicht, die die Suche treffen, in der Reihenfolge der Bibliothek. */
export function overviewResult<B extends FilterableBoard>(
  boards: readonly B[],
  filter: OverviewFilter
): OverviewResult<B> {
  const active = boards.filter((board) => !board.archived)
  if (active.length === 0) return { kind: 'empty' }
  const shown = active.filter((board) => inView(board, filter.view) && matchesQuery(board.name, filter.query))
  return shown.length > 0 ? { kind: 'boards', boards: shown } : { kind: 'noMatch' }
}
