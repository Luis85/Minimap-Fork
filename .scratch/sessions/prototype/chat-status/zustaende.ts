/** Zustände und Randfälle des Clickdummys „Statuswörter“ (sessions/129). Die Chats sind erfunden (daten.ts). */
import type { EdgeCase } from '@clickdummy/kit'

export const states: Record<string, string> = {
  karten: 'Übersicht, Karten',
  tabelle: 'Übersicht, Tabelle',
  gelesen: 'Zwei Antworten werden am Handy gelesen',
  'chat-bereit': 'Chat mit neuer Antwort öffnen',
  'chat-unklar': 'Unklarer Chat',
  heute: 'Vergleich: die Wörter von heute'
}

export const edgeCases: Record<string, EdgeCase> = {
  'unklar-eigen': { label: 'Andere Wahl: „unklar“ mit eigenem Zähler' },
  'terminal-wartet': { label: 'Andere Wahl: Terminal nie „bereit“' },
  graustufen: { label: 'Ohne Farbe ansehen' }
}

export const hint =
  'Klick auf einen Chat mit „bereit“ öffnet ihn und macht ihn gelesen; der Punkt links im Baum wird dabei grau. ' +
  'Die Übersicht ordnet sich beim Betreten und bleibt dann liegen. Lastdaten zeigen 30 Chats.'
