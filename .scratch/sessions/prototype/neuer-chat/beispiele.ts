/** Erfundene Karten für beide Entwürfe. */
import type { Decision, Prototype } from './teile'

export const openDecision = (): Decision => ({
  kind: 'decision',
  id: 'dauer',
  title: 'Dauer der Anmeldung',
  question: 'Wie lange soll eine Anmeldung auf fremden Geräten halten?',
  options: ['Gar nicht, jedes Mal fragen', '12 Stunden', '7 Tage'],
  state: 'open'
})
export const firstPrototype = (): Prototype => ({ kind: 'prototype', id: 'anmeldung', title: 'Anmeldung', version: 1, state: 'new' })
export const longAnswer =
  'Ich habe die Anmeldung an allen Stellen geprüft und umgebaut. Hier steht, was sich geändert hat und was noch offen ist.\n\n1. Dauer\nDer Wert stand an drei Stellen: in der Sitzung, im Gerät und in der Hilfe. Jetzt steht er nur noch in der Sitzung, und die beiden anderen lesen ihn dort. Auf eigenen Geräten gelten 30 Tage, auf fremden 12 Stunden.\n\n2. Erkennen eigener Geräte\nEin Gerät gilt als eigenes, wenn du es bei der Anmeldung bestätigst. Ohne Bestätigung bleibt es fremd. Du kannst es in den Einstellungen jederzeit wieder entfernen; dann meldet es sich beim nächsten Öffnen ab.\n\n3. Ablauf\nEine Woche vor dem Ende fragt die App einmal nach. Antwortest du nicht, läuft die Anmeldung aus, und dein angefangener Text bleibt auf dem Gerät.\n\n4. Tests\nZwölf Tests prüfen die Dauer, vier davon auf fremden Geräten. Alle laufen durch. Der alte Test, der 12 Stunden auf allen Geräten erwartete, prüft jetzt beide Fälle.\n\n5. Hilfe\nDie Hilfe nannte noch 14 Tage. Ich habe den Satz geändert und auf die Einstellung verwiesen.\n\nOffen\nWer heute angemeldet ist, behält seine alte Frist bis zur nächsten Anmeldung. Sollen die neuen Regeln sofort für alle gelten, müssen sich alle einmal neu anmelden. Das würde ich nicht ohne dein Wort tun.'
