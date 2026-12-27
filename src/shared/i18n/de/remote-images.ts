/** Anhänge einer Nachricht auf der Handyseite (Teil von `remote.ts`). */
export const remoteImages = {
  add: 'Hinzufügen',
  paste: 'Einfügen',
  pick: 'Foto oder Datei',
  removeFile: (name: string): string => `${name} entfernen`,
  /** Bilder und Dateien zusammen. */
  count: (count: number): string => (count === 1 ? '1 Anhang' : `${count} Anhänge`),
  one: (at: number): string => `Bild ${at}`,
  remove: (at: number): string => `Bild ${at} entfernen`,
  attached: (count: number): string => (count === 1 ? '1 Bild' : `${count} Bilder`),
  /** Ein gesendetes Bild an seiner Nachricht (remote-control/227). */
  nth: (at: number, of: number): string => (of === 1 ? 'Bild' : `Bild ${at} von ${of}`),
  open: (at: number, of: number): string => (of === 1 ? 'Bild öffnen' : `Bild ${at} von ${of}, öffnen`),
  gone: 'Bild nicht mehr da',
  ask: 'Was soll damit geschehen?',
  reading: 'Anhang wird vorbereitet',
  waits: 'Senden geht erst nach dem laufenden Auftrag.',
  full: '5 von 5 Anhängen',
  problem: {
    limit: 'Höchstens 5 Anhänge.',
    model: 'Dieses Modell liest keine Bilder.',
    unreadable: 'Bild nicht lesbar.',
    file: 'Nur Textdateien und Bilder.',
    large: 'Datei zu groß.',
    none: 'Nichts zum Einfügen.',
    denied: 'Kein Zugriff auf die Zwischenablage.',
    here: 'Hier geht nur Text.'
  }
}
