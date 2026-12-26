/** Einen Chat wecken, sobald sich eine Datei ändert (remote-control/124) oder eintritt, was sein Agent abonniert hat (138), oder nach Zeit (139; Teil von `remote.ts`). */
export const remoteWake = {
  title: 'Bei Änderung wecken',
  file: 'Datei im Projekt',
  text: 'Nachricht',
  on: 'Wecken',
  off: 'Nicht mehr wecken',
  active: 'Wird geweckt',
  halted: 'Wecken angehalten',
  reason: {
    limit: 'Fünfmal in Folge geweckt',
    run: 'Letzter Auftrag ohne Abschluss',
    day: '30-mal in 24 Stunden geweckt'
  },
  daily: 'Täglich wecken',
  time: 'Uhrzeit',
  again: (time: string) => `Wiedervorlage ${time}`,
  events: 'Wecken durch den Agenten',
  none: 'Keine',
  fileChanged: 'Datei geändert',
  once: 'Einmal',
  until: (time: string) => `Bis ${time}`,
  end: (what: string) => `Beenden: ${what}`,
  endAll: 'Alle beenden',
  forbid: 'Nicht mehr erlauben',
  allow: 'Erlauben'
}
