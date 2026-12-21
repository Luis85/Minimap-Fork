/** Austausch mit dem Studio (agent-driven-interactions/20): Fassung ins Studio, Studio-Stand zur Entscheidung. */
export const studioExchange = {
  /** Der Knopf im Rahmen einer Custom-Seite und der Dialog mit der Wahl der Version. */
  toStudio: 'Im Studio öffnen',
  chooseVersion: 'Version für das Studio',
  version: (version: number, current: boolean) => (current ? `Version ${version} (gezeigt)` : `Version ${version}`),
  open: 'Öffnen',
  cancel: 'Abbrechen',
  close: 'Schließen',
  loading: 'Versionen werden geladen',
  /** Name des Prototyps, wenn die Frage keinen Titel hat. */
  untitled: 'Ohne Titel',
  /** Die Herkunft eines Prototyps in der Liste des Studios. */
  origin: (version: number, at: string) => `Aus Version ${version}, ${at}`,
  /** Mit dem Titel der Ausgangsfrage. */
  originOf: (title: string, version: number, at: string) => `Aus „${title}“, Version ${version}, ${at}`,
  /** Der Eintrag im Menü eines Prototyps und sein Dialog. */
  offer: 'Zur Entscheidung stellen …',
  offerHeading: (name: string) => `„${name}“ zur Entscheidung stellen`,
  recipient: 'Empfänger',
  noSession: 'Keine Session zugeordnet',
  send: 'Zur Entscheidung stellen',
  offered: 'Zur Entscheidung gestellt',
  /** Frage und Optionen der neuen Entscheidung. */
  question: 'Diesen Stand übernehmen?',
  adopt: 'Übernehmen',
  discard: 'Verwerfen',
  failed: {
    unsupported: 'Nicht unterstützt',
    missing: 'Stand fehlt',
    unauthorized: 'Session nicht verbunden',
    gone: 'Nicht mehr vorhanden',
    'too-large': 'Zu groß',
    check_failed: 'Prüfung gesperrt',
    'no-environment': 'Kein Ordner geöffnet',
    failed: 'Fehlgeschlagen'
  }
}
