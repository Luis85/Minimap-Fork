import { retentionChoice } from './page-retention'

/** Berichte auf der Handyseite (Teil von `remote.ts`). */
export const remotePages = {
  title: 'Berichte',
  empty: 'Noch keine Berichte',
  gone: 'Dieser Bericht ist nicht mehr verfügbar.',
  ticketGone: 'Dieses Ticket ist nicht mehr verfügbar.',
  /** Wann die gezeigte Fassung entstand. */
  created: 'Angelegt',
  updated: 'Aktualisiert',
  /** Welcher Art eine Karte im Chat ist. */
  purpose: { report: 'Bericht', decision: 'Entscheidung', quiz: 'Quiz' },
  onComputer: 'Am Rechner öffnen',
  /** Was der Agent eines Chats angelegt hat; das kleine Zeichen am Ende eines Auftrags und der Abschnitt im Blatt. */
  made: 'Erstellt',
  openOne: (kind: string, title: string): string => `${kind} öffnen${title ? `: ${title}` : ''}`,
  several: (count: number): string => `${count} Berichte öffnen`,
  all: (count: number): string => `Alle ${count} anzeigen`,
  /** Die Frist hat die Seite entfernt (remote-control/256). */
  notKept: 'Nicht mehr aufbewahrt',
  /** Wie lange der Rechner Berichte aufbewahrt, und wo es sich ändern lässt. */
  retention: 'Aufbewahrung',
  retentionChoice,
  retentionPlace: 'Ändern am Rechner: Einstellungen, „Entscheidungen“',
  /** Ob die Chats eines Projekts Berichte anlegen dürfen. */
  access: 'Chats dürfen Berichte anlegen',
  on: 'Erlaubt',
  off: 'Aus',
  allow: 'Erlauben',
  revoke: 'Zurücknehmen',
  problem: {
    missing: 'Projekt nicht mehr offen',
    unavailable: 'Am Rechner ausgeschaltet',
    unsaved: 'Nicht gespeichert',
    right: 'Dieses Gerät darf das nicht',
    uncertain: 'Nicht bestätigt'
  },
  /** Womit ein Agent im Chat um die Erlaubnis bittet. */
  ask: (project: string): string =>
    `Alle Chats in „${project}“ dürfen Berichte und Fragen anlegen und ändern.\n` +
    'Zurücknehmen: am Rechner unter Einstellungen, „Entscheidungen in diesem Ordner“, am Handy unter Projekte, „Berichte“.'
}
