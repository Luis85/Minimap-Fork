/** Die Übersicht der Chats auf der Handyseite (Teil von `remote.ts`, remote-control/96). */
export const remoteChats = {
  /** Die Zeile über der Liste. */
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
  favorite: (title: string): string => `Favorit: ${title}`,
  unsaved: 'Favorit nicht geändert.',
  /** Umstellen in der eigenen Reihenfolge (remote-control/210). */
  arrange: 'Ordnen',
  arranged: 'Fertig',
  up: (title: string): string => `Nach oben: ${title}`,
  down: (title: string): string => `Nach unten: ${title}`,
  moved: (title: string, at: number, of: number): string => `„${title}“ an Stelle ${at} von ${of}`,
  unmoved: 'Reihenfolge nicht geändert.'
}
