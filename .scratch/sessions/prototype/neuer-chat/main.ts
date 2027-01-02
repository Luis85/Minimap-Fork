// Clickdummy sessions/131 und 132: vom Klick auf „Neuer Chat“ bis zum ersten Senden (Fork-PR 62, sessions/112).
// `npm run clickdummy -- sessions/neuer-chat`, statisch `npm run clickdummy:build -- sessions/neuer-chat`.
import { mountClickdummy } from '@clickdummy/kit'

await mountClickdummy({
  root: () => import('./NeuerChat.vue'),
  states: {
    leer: 'Neuer Chat, noch leer',
    menue: 'Das Menü am Plus',
    suche: 'Projektsuche im Menü am Plus',
    auftrag: 'Auftrag mit Angaben: Fehler beheben',
    ticket: 'Neuer Chat aus einem Ticket',
    aenderungen: 'Neuer Chat neben Änderungen',
    handy: 'Derselbe Composer am Handy',
    'handy-menue': 'Das Menü am Plus am Handy',
    verlauf: 'Chat mit fertiger Antwort und Daumen',
    lang: 'Eine lange Antwort',
    verknuepft: 'Ein Zähler ist offen',
    laeuft: 'Der Agent arbeitet, eine Nachricht wartet',
    entscheidung: 'Eine Entscheidung im Verlauf',
    clickdummy: 'Ein Clickdummy im Verlauf',
    freigabe: 'Der Agent braucht eine Freigabe',
    'handy-verlauf': 'Derselbe Verlauf am Handy',
    entwuerfe: 'Zwei Entwürfe warten in der Liste',
    fortsetzen: 'In neuem Chat fortsetzen',
    seitenleiste: 'Neuer Chat in der rechten Seitenleiste',
    terminal: 'Neuer Chat im Terminal',
    senden: 'Wird gesendet, mit neuem Worktree',
    verfallen: 'Nach dem Neustart fehlt das Konto',
    'zwei-fenster': 'Ein Entwurf ist in einem anderen Fenster offen',
    abgelehnt: 'Nicht gesendet',
    'unklar-beendet': 'Unklar, der alte Prozess ist beendet',
    'unklar-laeuft': 'Unklar, der alte Prozess läuft noch',
    'unklar-offen': 'Unklar, nicht feststellbar'
  },
  edgeCases: {
    limit: { label: 'Nicht gesendet: Limit erreicht' },
    platte: { label: 'Nicht gesendet: Platte voll' },
    viele: { label: 'Acht Entwürfe' }
  },
  hint: 'Schreib etwas und sende es, oder klick oben links noch einmal auf „Neuer Chat“. Neu laden ersetzt den Neustart: Die Entwürfe sind dann noch da. „Zurücksetzen“ räumt auf.',
  host: 'win32',
  language: 'de'
})
