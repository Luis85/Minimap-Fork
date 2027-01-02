// Clickdummy composer/05 auf der echten Handyseite von Remote Control: Rahmen, Kopf, Liste und Reiter von dort, Composer und
// Verlauf aus `sessions/neuer-chat`. Gebaut mit `node .scratch/composer/prototype/handy/build.mjs`: Nuxt UI kennt die Werkbank nicht.
import { mountClickdummy } from '@clickdummy/kit'

await mountClickdummy({
  root: () => import('./Handy.vue'),
  states: {
    liste: 'Chatliste',
    neu: 'Neuer Chat aus der Liste',
    chat: 'Chat, Composer in Ruhe',
    lang: 'Eine lange Antwort',
    verknuepft: 'Ein Zähler ist offen',
    laeuft: 'Der Agent arbeitet, eine Nachricht wartet',
    entscheidung: 'Eine Entscheidung im Verlauf',
    clickdummy: 'Ein Clickdummy im Verlauf',
    freigabe: 'Der Agent braucht eine Freigabe',
    schreiben: 'Chat, beim Schreiben',
    menue: 'Kontextmenü im Chat',
    suche: 'Projektsuche',
    auftrag: 'Auftrag mit Angaben',
    pull: 'Lieferung mit Composer'
  },
  hint: 'Unten in der Liste beginnt ein neuer Chat. Im Chat stehen über dem Feld die Zeichen für alles, was daran hängt. Der dritte Reiter zeigt denselben Composer an einer Lieferung.',
  language: 'de'
})
