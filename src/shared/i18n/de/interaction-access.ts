/** Aktivierung der Entscheidungen (agent-driven-interactions/10): Vorgabe für alle Ordner und Wahl dieses Ordners. */
export const interactionAccess = {
  /** Die Einstellung in der Liste der Erweiterungen. */
  globalDefault: 'Für alle Ordner ein',
  folder: 'Entscheidungen in diesem Ordner',
  choice: {
    default: (on: boolean) => `Wie für alle Ordner (${on ? 'ein' : 'aus'})`,
    on: 'Ein',
    off: 'Aus'
  },
  state: {
    active: 'Aktiv',
    inactive: 'Inaktiv',
    unsupported: 'Nicht unterstützt',
    unsaved: 'Nicht gespeichert'
  }
}
