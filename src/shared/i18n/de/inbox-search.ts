export const searchTools = {
  defer: 'Vertagen …',
  until: 'Vertagen bis',
  date: 'Datum und Uhrzeit',
  accept: 'Vertagen',
  wake: 'Zurückholen',
  change: 'Ändern …',
  waiting: (due: string) => 'Vertagt bis ' + due,
  presets: {
    half: 'In 30 Minuten',
    hour: 'In 1 Stunde',
    afternoon: 'Heute Nachmittag',
    morning: 'Morgen früh',
    workday: 'Nächster Arbeitstag'
  },
  remove: (term: string) => term + ' entfernen',
  searching: 'Suche läuft …',
  failed: 'Suche fehlgeschlagen',
  quick: 'Schnellsuche',
  choose: 'Suche auswählen',
  quickOptions: {
    reviewer: 'Vom Prüfer',
    unread: 'Ungelesene Nachrichten',
    decision: 'Entscheidungen',
    failed: 'Fehlgeschlagene Zustellungen',
    artifact: 'Mit Artefakt'
  }
}
