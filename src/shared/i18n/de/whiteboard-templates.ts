/** Vorlagen der Whiteboards: Ansicht, Kachelmenü und Dialoge (whiteboard-vorlagen/01). */
export const whiteboardTemplates = {
  title: 'Vorlagen',
  empty: 'Keine Vorlagen',
  saveMenu: 'Als Vorlage sichern …',
  saveTitle: 'Als Vorlage sichern',
  renameTitle: 'Vorlage umbenennen',
  name: 'Name',
  save: 'Sichern',
  saving: 'Wird gesichert …',
  rename: 'Speichern',
  renaming: 'Wird gespeichert …',
  cancel: 'Abbrechen',
  close: 'Dialog schließen',
  openMenu: 'Vorlage öffnen',
  renameMenu: 'Umbenennen …',
  removeMenu: 'Vorlage entfernen …',
  actions: (name: string) => `Aktionen für „${name}“`,
  removeTitle: (name: string) => `Vorlage „${name}“ entfernen?`,
  remove: 'Entfernen',
  removing: 'Wird entfernt …',
  problem: {
    empty: 'Name fehlt',
    invalid: 'Kein gültiger Dateiname',
    taken: 'Name bereits vergeben',
    gone: 'Vorlage nicht mehr vorhanden',
    loop: 'Nicht möglich'
  }
}

export type WhiteboardTemplatesMessages = typeof whiteboardTemplates
