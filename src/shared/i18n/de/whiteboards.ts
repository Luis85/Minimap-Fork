/** Die Whiteboard-Bibliothek: Übersicht, Seitenleiste und Speicherbereich (whiteboards/02). */
export const whiteboards = {
  title: 'Whiteboards',
  all: 'Alle Whiteboards',
  groups: 'Gruppen',
  noGroups: 'Keine Gruppen',
  empty: 'Noch keine Whiteboards',
  ungrouped: 'Ohne Gruppe',
  search: 'Whiteboards suchen',
  noMatch: 'Keine Treffer',
  /** Warum eine Kachel keine Vorschau hat (whiteboards/03). */
  problem: {
    missing: 'Datei fehlt',
    outside: 'Außerhalb des Bereichs',
    unreadable: 'Nicht lesbar',
    tooLarge: 'Zu groß',
    invalid: 'Kein gültiges Canvas'
  },
  scope: {
    label: 'Speicherbereich',
    project: 'Projekt',
    personal: 'Persönlich'
  }
}

export type WhiteboardsMessages = typeof whiteboards
