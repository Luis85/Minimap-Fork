/** Proben am iPhone vor 276, 292 und 295 (Teil von `remote.ts`). Nur bis zur Entscheidung, danach fällt alles weg. */
export const remoteProbe = {
  title: 'Proben',
  link: 'Weblink',
  wayA: 'example.com, Weg A',
  wayB: 'example.com, Weg B',
  loaded: (time: string): string => `Seite geladen um ${time}`,
  returned: (count: number): string => (count === 1 ? '1 Mal zurückgekehrt' : `${count} Mal zurückgekehrt`),
  shot: 'Bildschirmfoto',
  capture: 'Echte Aufnahme',
  possible: 'möglich',
  missing: 'fehlt',
  failed: 'nicht gelungen',
  take: 'Aufnehmen',
  draw: 'Seite nachzeichnen',
  compare: 'Echtes Foto daneben',
  drawn: 'Nachgezeichnet',
  real: 'Echt',
  took: (ms: number): string => `${ms} ms`,
  locked: 'nur als Zeichnung, nicht als Bild zu speichern',
  swipe: 'Wischen',
  swipeOpen: 'Langer Chat, 500 Nachrichten',
  duration: 'Dauer',
  threshold: 'Schwelle',
  frames: (count: number, slowest: number, late: number): string =>
    `${count} Bilder · langsamstes ${slowest} ms · ${late} über 20 ms`
}
