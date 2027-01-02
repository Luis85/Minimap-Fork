import { mountClickdummy } from '@clickdummy/kit'

await mountClickdummy({
  root: () => import('./Checks.vue'),
  states: { pull: 'Beim Pull Request', freigabe: 'Freigabe', laufzeiten: 'Laufzeiten' },
  hint: 'Einen Check antippen zeigt seine Ausgabe oder seine Gruppe. „Prüfen“ führt zur Freigabe, „Laufzeiten“ zur Auswertung. Alle Läufe sind erfunden.',
  host: 'linux',
  language: 'de'
})
