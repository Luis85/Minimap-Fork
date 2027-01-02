/** Die Texte der Seite „Laufzeiten der Checks“ (checks/08); sie laden mit der Seite. */
export const checkDurations = {
  period: 'Zeitraum',
  days: (days: number) => `${days} Tage`,
  runs: (runs: number, failed: number) => `${runs === 1 ? '1 Lauf' : `${runs} Läufe`}, ${failed} durchgefallen`,
  typicalOf: (duration: string) => `typisch ${duration}`,
  noTypical: 'nie bestanden',
  last: 'Letzte',
  typical: 'Typisch',
  longest: 'Längste',
  failed: 'Durchgefallen',
  none: 'Keine',
  slower: (commit: string) => `Langsamer seit Commit ${commit}`,
  history: 'Verlauf, ältester Lauf zuerst',
  commit: (commit: string) => `Commit ${commit}`,
  uncommitted: 'mit Änderungen ohne Commit',
  states: {
    passed: 'bestanden',
    failed: 'durchgefallen',
    cancelled: 'abgebrochen',
    broken: 'ohne Ergebnis'
  },
  openRun: 'Lauf öffnen',
  cancelled: (count: number) => `${count} abgebrochen`,
  broken: (count: number) => `${count} ohne Ergebnis, etwa wegen der Zeitgrenze`,
  apart: (runs: string) => `Zählt nicht zur Laufzeit: ${runs}.`,
  counted: 'Typisch und längste zählen nur bestandene Läufe.',
  parts: 'Wo die Zeit bleibt',
  empty: 'In diesem Zeitraum lief kein Check.',
  unread: 'Laufzeiten nicht lesbar.',
  retry: 'Erneut versuchen'
}
