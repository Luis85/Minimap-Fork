/** Die Übersicht der Chats auf der Handyseite (Teil von `remote.ts`, remote-control/96). */
export const remoteChats = {
  /** Die Zeile über der Liste. */
  people: {
    onlyMembers: 'Bitte eine Person aus diesem Gespräch wählen.',
    switchTo: (name: string): string => `Zu ${name} wechseln`,
    openOverview: (name: string): string => `${name} – Übersicht öffnen`,
    noSessions: 'Noch keine Sessions',
    tapAgain: 'Tippe unten erneut auf die Sprechblase, um deine Agenten zu sehen.',
    sessions: 'Sessions',
    agents: 'Agenten',
    main: 'Hauptchat',
    history: 'Verlauf öffnen',
    fresh: 'Neue Session',
    knowledge: 'Projektwissen bleibt verfügbar. Der Verlauf beginnt leer.',
    search: 'Agent oder Gespräch suchen',
    all: 'Alle',
    unread: 'Ungelesen',
    questions: 'Offene Fragen',
    empty: 'Keine Treffer',
    lead: 'Koordiniert',
    invite: 'Teilnehmende hinzufügen',
    listening: 'Liest mit',
    hint: (name: string): string => `Nur ${name} antwortet. Die anderen lesen mit.`,
    contact: 'Ansprechpartner',
    profile: 'Profil',
    none: 'Noch keine weiteren Sessions',
    overview: 'Zur Übersicht'
  },
  view: 'Gruppierung, Sortierung und Filter',
  group: 'Gruppierung',
  groups: {
    project: 'Nach Projekt',
    pull: 'Nach Pull Request',
    own: 'Eigene Gruppen',
    none: 'Ohne Gruppen'
  },
  sort: 'Sortierung',
  sorts: { own: 'Eigene Reihenfolge', active: 'Zuletzt aktiv', oldest: 'Am längsten ruhig', title: 'Nach Titel' },
  favorites: 'Favoriten',
  /** Was unter den Favoriten steht, wenn nichts gruppiert ist. */
  others: 'Weitere',
  noPull: 'Ohne Pull Request',
  /** Die Wahl im Menü der Zeile. */
  favorite: 'Favorit',
  menu: (title: string): string => `Aktionen für „${title}“`,
  upward: 'Nach oben',
  downward: 'Nach unten',
  empty: 'Noch keine Chats',
  first: 'Schreib unten, was entstehen soll.',
  forbidden: 'Dieses Gerät darf keine Chats beginnen. Erlaube am Rechner „Sessions starten“.',
  unsaved: 'Favorit nicht geändert.',
  /** Umstellen in der eigenen Reihenfolge (remote-control/210). */
  arrange: 'Ordnen',
  arranged: 'Fertig',
  up: (title: string): string => `Nach oben: ${title}`,
  down: (title: string): string => `Nach unten: ${title}`,
  moved: (title: string, at: number, of: number): string => `„${title}“ an Stelle ${at} von ${of}`,
  unmoved: 'Reihenfolge nicht geändert.',
  /** Ein langer Druck griff nichts (remote-control/224). */
  stuck: {
    sort: 'Ziehen geht nur in der eigenen Reihenfolge.',
    right: 'Dieses Gerät darf nichts umstellen. Erlaube am Rechner „Freigaben und Terminaleingaben“.',
    alone: 'In dieser Gruppe steht nur ein Chat.'
  }
}
