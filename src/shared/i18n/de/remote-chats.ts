/** Die Übersicht der Chats auf der Handyseite (Teil von `remote.ts`, remote-control/96). */
export const remoteChats = {
  /** Die Zeile über der Liste. */
  view: 'Gruppierung, Sortierung und Filter',
  group: 'Gruppierung',
  groups: {
    status: 'Nach Status',
    project: 'Nach Projekt',
    pull: 'Nach Pull Request',
    own: 'Eigene Gruppen',
    none: 'Ohne Gruppen'
  },
  sort: 'Sortierung',
  sorts: { newest: 'Zuletzt aktiv', oldest: 'Am längsten ruhig', title: 'Nach Titel' },
  favorites: 'Favoriten',
  /** Was unter den Favoriten steht, wenn nichts gruppiert ist. */
  others: 'Weitere',
  noPull: 'Ohne Pull Request',
  favorite: (title: string): string => `Favorit: ${title}`,
  unsaved: 'Favorit nicht geändert.'
}
