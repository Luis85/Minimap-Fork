/** Eigene Gruppen für Chats auf der Handyseite (Teil von `remote.ts`, remote-control/120). */
export const remoteGroups = {
  create: 'Neue Gruppe',
  /** In der Auswahl an der Zeile: Danach kommt noch der Name. */
  createFor: 'Neue Gruppe …',
  name: 'Name der Gruppe',
  rest: 'Ohne Gruppe',
  of: (title: string): string => `Gruppe: ${title}`,
  edit: (name: string): string => `Gruppe bearbeiten: ${name}`,
  save: 'Speichern',
  remove: 'Löschen',
  ask: (name: string): string => `Gruppe „${name}“ löschen?`,
  reason: {
    empty: 'Der Name fehlt.',
    taken: 'Diesen Namen gibt es schon.',
    gone: 'Das gibt es nicht mehr.',
    failed: 'Nicht gespeichert.',
    offline: 'Keine Verbindung. Nicht bestätigt.'
  }
}
