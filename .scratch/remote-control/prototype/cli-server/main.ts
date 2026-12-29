/** Entwurf für den lokalen Server aus #384. Nur Beispieldaten, keine Verbindung. */
import { mountClickdummy } from '@clickdummy/kit'

await mountClickdummy({
  root: () => import('./Server.vue'),
  states: {
    koppeln: 'Code am Handy eingeben',
    pruefen: 'Gerät am Rechner prüfen',
    projekte: 'Freigegebene Projekte',
    lesen: 'Sessions ohne Startrecht',
    chat: 'Im Chat arbeiten',
    update: 'Neue Version bereit',
    entzogen: 'Gerät entfernt'
  },
  hint: 'Code 426813 eingeben. Am Rechner die Kennung vergleichen und nur Website freigeben. Im Chat ein Update einspielen und den Entwurf prüfen.',
  language: 'de',
  loadData: () => undefined
})
