/** Texte: siehe ../index.ts. Abschnitt `browser`: die Browser-Ansicht des Studios (design-studio/09). */
export const browser = {
  heading: 'Studio',
  tabs: 'Tabs',
  newTab: 'Neuer Tab',
  closeTab: 'Tab schließen',
  /** Ein neunter Tab (S14). */
  limit: 'Höchstens 8 Tabs',
  untitled: 'Neuer Tab',
  back: 'Zurück',
  forward: 'Vorwärts',
  reload: 'Neu laden',
  stop: 'Stopp',
  address: 'Adresse',
  origin: {
    file: 'Lokale Datei',
    'local-server': 'Lokaler Server',
    external: 'Extern'
  },
  modes: 'Modus',
  mode: {
    browse: 'Durchsuchen',
    elements: 'Elemente markieren',
    area: 'Bereich markieren'
  },
  leaveMode: 'Markieren beenden',
  loading: 'Lädt',
  empty: {
    title: 'Kein Tab offen',
    open: 'Prototyp öffnen'
  },
  problem: {
    unreachable: 'Dev-Server nicht erreichbar',
    blocked: 'Adresse blockiert',
    crashed: 'Browser-Tab wurde beendet',
    unavailable: 'Browser nicht verfügbar',
    failed: 'Seite nicht geladen',
    retry: 'Erneut versuchen',
    changeAddress: 'Adresse ändern'
  },
  frozen: 'Eingefrorene Seite',
  /** Die Datei wurde gespeichert, während ein Entwurf oder eine Markierung offen ist (BR-06). */
  newVersion: 'Neue Version verfügbar'
}

export type BrowserMessages = typeof browser
