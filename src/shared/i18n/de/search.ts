/** Die Suche der App (suche/02): Overlay, Reiter, Gruppen. */
export const search = {
  /** Titel des Befehls und Name der Lupe. */
  open: 'Suchen',
  /** Strg+F (suche/07): die Suche mit „Sessions“. */
  openSessions: 'Sessions suchen',
  /** Tooltip der Lupe: nur der Name und das Kürzel. */
  openTitle: (keys: string) => `Suchen (${keys})`,
  label: 'Suche',
  field: 'Suchen',
  placeholder: (folder: string) => `In „${folder}“ suchen`,
  placeholderStart: 'Suchen',
  close: 'Suche schließen',
  hits: 'Treffer',
  filters: 'Filter',
  noMatch: (query: string) => `Nichts passt zu „${query}“.`,
  tabs: {
    all: 'Alle',
    sessions: 'Sessions',
    actions: 'Aktionen',
    tickets: 'Tickets',
    files: 'Dateien',
    chats: 'Chats',
    text: 'Text'
  },
  groups: {
    quick: 'Schnellaktionen',
    recent: 'Zuletzt verwendet',
    sessions: 'Sessions',
    tickets: 'Tickets',
    files: 'Dateien',
    actions: 'Aktionen',
    chats: 'Chats',
    worktrees: 'Worktrees',
    shells: 'Terminals',
    folders: 'Ordner',
    text: 'Text'
  },
  /** Zustand als Wort und Kontext der Treffer aus Sessions und Tickets (suche/03). */
  hit: {
    archived: 'archiviert',
    closed: 'geschlossen',
    feature: 'Feature',
    epic: 'Epic'
  },
  /** Der Link einer Gruppe unter „Alle“ in ihren Reiter. */
  more: (group: string) => `Alle ${group}`
}

export type SearchMessages = typeof search
