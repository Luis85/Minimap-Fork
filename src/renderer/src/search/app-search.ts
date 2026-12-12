/**
 * Die Suche der App (suche/02): Reiter, Präfixe, Quellen und ihre Gruppen, ohne
 * Oberfläche. Jede Kategorie ist eine Quelle hinter `SearchSource` (Q32); eine
 * neue ist eine Datei unter `sources/` und eine Zeile in `use-search-sources.ts`.
 * Ihr Platz unter „Alle“ und ihr Reiter stehen schon hier.
 */
import type { TextPart } from './match'

/** Die Filter-Reiter im Fuß, in dieser Folge (Q12). */
export const SEARCH_TABS = ['all', 'sessions', 'actions', 'tickets', 'files', 'chats', 'text'] as const
export type SearchTab = (typeof SEARCH_TABS)[number]

/** Auf der Startseite gibt es nur Aktionen (Q26). */
export const START_TABS: readonly SearchTab[] = ['all', 'actions']

/**
 * Die Gruppen unter „Alle“ in fester Folge (Q21); jede ist eine Quelle. „Ordner“
 * gibt es nur auf der Startseite (Q26, suche/05).
 */
export const SOURCE_ORDER = [
  'sessions',
  'tickets',
  'files',
  'actions',
  'chats',
  'worktrees',
  'shells',
  'folders'
] as const
/** „Text“ steht nur in seinem Reiter, nicht unter „Alle“ (Q5). */
export type SourceId = (typeof SOURCE_ORDER)[number] | 'text'

/** Der Reiter jeder Quelle. Worktrees und Terminals erscheinen nur unter „Alle“ (Q12). */
const SOURCE_TAB: Readonly<Record<SourceId, SearchTab | undefined>> = {
  sessions: 'sessions',
  tickets: 'tickets',
  files: 'files',
  actions: 'actions',
  chats: 'chats',
  worktrees: undefined,
  shells: undefined,
  folders: undefined,
  text: 'text'
}

/** Höchstens so viele Treffer je Gruppe unter „Alle“; die volle Liste im Reiter. */
export const GROUP_LIMIT = 5

/** Hier, oder daneben in einem neuen Feld (Mod+Enter, Q19). */
export type OpenMode = 'here' | 'beside'

/** Die Symbole der Treffer, Namen aus `AppIcon.vue`. */
export type SearchIcon =
  | 'plus'
  | 'terminalPlus'
  | 'terminal'
  | 'folder'
  | 'file'
  | 'settings'
  | 'save'
  | 'history'
  | 'panel'
  | 'cards'
  | 'board'
  | 'layers'
  | 'app'
  | 'arrow'
  | 'back'
  | 'left'
  | 'close'
  | 'play'
  | 'stop'
  | 'code'
  | 'branch'
  | 'list'

/** Eine Zeile der Treffer: Daten, kein HTML (Q7). */
export interface SearchHit {
  /** Eindeutig in seiner Quelle; die Quelle findet damit, was sie öffnet. */
  id: string
  source: SourceId
  /** Der Titel, die Stellen zur Eingabe markiert. */
  parts: readonly TextPart[]
  icon: SearchIcon
  /**
   * Statt des Symbols: das einer Datei nach ihrem Namen (`FileGlyph.vue`) oder ein
   * Punkt im Ton eines Status (`dot`: die Klasse, etwa die einer Session).
   */
  glyph?: { file: string } | { dot: string } | undefined
  /** Ein Wort zum Stand, etwa „läuft“; `tone` ist die Klasse dafür. */
  status?: { word: string; tone: string } | undefined
  /** Rechts: Ordner, Feature, Ticket. */
  context?: string | undefined
  /** Rechts statt des Kontexts: das Kürzel einer Aktion, wie das Menü es schreibt. */
  keys?: string | undefined
  /** Lässt sich mit Mod+Enter daneben öffnen. */
  beside?: boolean | undefined
  /** Ausgeblendet (archiviert, geschlossen): hinten und zurückgenommen. */
  faded?: boolean | undefined
}

/**
 * Eine Kategorie der Suche (Q32). `search` bekommt die Eingabe ohne Präfix und
 * liefert die Treffer, die besten zuerst; ohne Eingabe, was der Reiter leer zeigt.
 * Eine neue Eingabe bricht die vorige ab (`signal`). `open` tut, was ein Klick auf
 * das Element tut (Q19); die Suche ist dann schon zu.
 */
export interface SearchSource {
  id: SourceId
  search(query: string, signal: AbortSignal): readonly SearchHit[] | Promise<readonly SearchHit[]>
  open(hit: SearchHit, mode: OpenMode): void
}

export type GroupId = 'quick' | 'recent' | SourceId

export interface SearchGroup {
  id: GroupId
  hits: readonly SearchHit[]
  /** Unter „Alle“, wenn die Gruppe mehr hat: der Reiter mit allen. */
  more?: SearchTab
}

export function tabsFor(inEnvironment: boolean): readonly SearchTab[] {
  return inEnvironment ? SEARCH_TABS : START_TABS
}

/** Die Eingabe und der Reiter, der gilt: `>` heißt Aktionen, `#` Tickets (Q25), wo es den Reiter gibt. */
export function parseQuery(
  input: string,
  tab: SearchTab,
  tabs: readonly SearchTab[]
): { tab: SearchTab; query: string; prefix?: '>' | '#' } {
  const first = input.trimStart()[0]
  const prefix = first === '>' || first === '#' ? first : undefined
  const prefixed = prefix && (prefix === '>' ? 'actions' : 'tickets')
  if (prefix && prefixed && tabs.includes(prefixed)) {
    return { tab: prefixed, query: input.trimStart().slice(1).trim(), prefix }
  }
  return { tab, query: input.trim() }
}

/** Ein gewählter Reiter gilt: Das Präfix fällt aus der Eingabe. */
export function withTab(input: string, tab: SearchTab, tabs: readonly SearchTab[]): { input: string; tab: SearchTab } {
  return parseQuery(input, tab, tabs).prefix ? { input: input.trimStart().slice(1).trimStart(), tab } : { input, tab }
}

/** Der Reiter `step` weiter, rundum. */
export function cycleTab(tabs: readonly SearchTab[], current: SearchTab, step: number): SearchTab {
  const index = Math.max(0, tabs.indexOf(current))
  return tabs[(index + step + tabs.length) % tabs.length]!
}

/** Die Quellen, die der Reiter fragt: unter „Alle“ die der Gruppen, sonst die eine des Reiters. */
export function sourcesFor<S extends Pick<SearchSource, 'id'>>(tab: SearchTab, sources: readonly S[]): S[] {
  return sources.filter(({ id }) =>
    tab === 'all' ? (SOURCE_ORDER as readonly SourceId[]).includes(id) : SOURCE_TAB[id] === tab
  )
}

/** Die Gruppen zu den Treffern je Quelle: unter „Alle“ in fester Folge und gekürzt, sonst die des Reiters ganz. */
export function groupResults(tab: SearchTab, results: ReadonlyMap<SourceId, readonly SearchHit[]>): SearchGroup[] {
  if (tab !== 'all') {
    return sourcesFor(
      tab,
      [...results.keys()].map((id) => ({ id }))
    )
      .map(({ id }) => ({ id, hits: results.get(id) ?? [] }))
      .filter(({ hits }) => hits.length)
  }
  return SOURCE_ORDER.flatMap((id) => {
    const hits = results.get(id) ?? []
    if (!hits.length) return []
    const more = hits.length > GROUP_LIMIT ? SOURCE_TAB[id] : undefined
    return [{ id, hits: hits.slice(0, GROUP_LIMIT), ...(more && { more }) }]
  })
}

/**
 * Ohne Eingabe unter „Alle“ (Q4): oben die Schnellaktionen, darunter je Kategorie,
 * was zuletzt verwendet wurde (`recent`, kommt mit suche/05).
 */
export function emptyGroups({
  quick,
  recent
}: {
  quick: readonly SearchHit[]
  recent: readonly SearchGroup[]
}): SearchGroup[] {
  return [{ id: 'quick' as const, hits: quick }, ...recent].filter(({ hits }) => hits.length)
}

/** Alle Treffer in der Folge der Gruppen: für die Pfeiltasten und `aria-activedescendant`. */
export function flatHits(groups: readonly SearchGroup[]): SearchHit[] {
  return groups.flatMap(({ hits }) => hits)
}
