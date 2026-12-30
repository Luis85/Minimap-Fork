/** Einträge aus Minimap an einer Nachricht (remote-control/246), Teil von `remote.ts`. */
export const remoteMentions = {
  pick: 'Aus Minimap',
  field: 'Suchen',
  filter: 'Filter',
  tabs: { all: 'Alle', sessions: 'Sessions', tickets: 'Tickets', files: 'Dateien' },
  recent: 'Zuletzt verwendet',
  kinds: { session: 'Session', ticket: 'Ticket', feature: 'Feature', epic: 'Epic', file: 'Datei', view: 'Ansicht' },
  /** Was am Handy gerade zu sehen ist, an der Nachricht (remote-control/291). */
  view: {
    pick: 'Meine Ansicht',
    filtered: (page: string, by: string): string => `${page}, gefiltert nach ${by}`,
    /** Der Entwurf einer Idee statt ihres Gesprächs. */
    draft: 'Entwurf',
    /** Am Eingabefeld: Der Chat gehört woandershin als das Gezeigte. */
    foreign: 'anderes Projekt'
  },
  closed: 'geschlossen',
  more: (group: string): string => `Alle ${group}`,
  /** Der Rechner schickt nicht mehr. */
  cut: (count: number): string => `Die ersten ${count} Treffer`,
  none: (query: string): string => `Nichts passt zu „${query}“.`,
  empty: 'Keine Einträge.',
  reading: 'Dateien werden gelesen …',
  unread: 'Tickets nicht lesbar.',
  failed: 'Suche nicht erreichbar.',
  full: '10 von 10 Einträgen',
  remove: (title: string): string => `${title} entfernen`,
  gone: 'nicht mehr da',
  /** Am Eingabefeld, solange einer fehlt. */
  lost: 'Ein Eintrag ist nicht mehr da.',
  count: (count: number): string => (count === 1 ? '1 Eintrag' : `${count} Einträge`)
}
