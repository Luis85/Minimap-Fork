---
stage: verify
---

# 310: Jede Nachricht im Chat zeigt ihre Uhrzeit

**What to build:** Im Verlauf steht an jedem Turn, wann er war: beim Agenten rechts neben dem Namen, bei den eigenen Nachrichten links neben dem Kopierknopf.

**Type:** task

**Status:** ready-for-agent

Meldung: FB-113 · Verwandt: 234 (Kopierknopf unter der eigenen Nachricht), 233 (Weck-Zeile), 263 (Rollen), 293 (wartende Nachrichten)

Plan: [Nahtlos weiterarbeiten](../specs/nahtlos.md)

## Anlass

Der Nutzer: „wir brauchen einen timestamp bei den jeweiligen turns im chat. auf der llm seite kann es rechts neben den namen. Auf user seite links neben den copy button“

**Nutzen:** Wer später zurückkommt, sieht, wann etwas gefragt und beantwortet wurde und wie frisch ein Stand ist.

## Befund

**Belegt** (nur gelesen):

- `ChatMessage.vue` zeichnet beide Seiten: den Namen als `.author`, bei Folgenachrichten nur vorgelesen, und den Kopierknopf der eigenen Nachricht als `.under`.
- Der Rechner merkt sich je Auftrag, wann er welches Ereignis sah (`observed`, genutzt in `page-cards.ts`). Ältere Aufträge haben diese Zeiten nicht.
- Beim Handy kommt davon nichts an: Der Eintrag im Verlauf (`session-history.ts`) hat kein Feld dafür, und `chat-history.ts` fasst Textstücke ohne Zeit zusammen.
- Andere Dauern schickt der Rechner als „vor so viel Millisekunden“, damit eine falsch gehende Uhr am Handy nicht stört.

## Abnahmekriterien

- [x] Rechts neben dem Namen des Agenten steht klein und gedämpft, wann seine Antwort begann. Bei der eigenen Nachricht steht links neben dem Kopierknopf, wann sie gesendet wurde.
  - Prüfung: standard · Komponententest · Nutzer
- [x] Heute steht nur die Uhrzeit, gestern „Gestern“ mit Uhrzeit, davor das Datum mit Uhrzeit, im Format der Sprache der App. Nach Mitternacht stimmt es ohne Neuladen.
  - Prüfung: standard · Unit-Test mit gestellter Uhr
- [x] Folgen mehrere Antworten ohne sichtbaren Namen aufeinander, steht die Zeit nur einmal oben.
  - Prüfung: standard · Komponententest
- [x] Eine nachgereichte oder gewartete Nachricht zeigt, wann der Agent sie bekam. Solange sie unterwegs ist oder wartet, steht keine Zeit da.
  - Prüfung: standard · Komponententest
- [x] Fehlt die Zeit, etwa bei alten Aufträgen, bleibt die Stelle ohne Lücke leer. Es steht nie eine geschätzte Zeit da.
  - Prüfung: critical · Unit-Test
- [x] Die Zeit bleibt dieselbe nach Neuladen, Fortsetzen und Neustart der App und stimmt auch in geerbten Teilen eines Zweigs.
  - Prüfung: critical · Test am Hauptprozess
- [ ] Beim Senden, beim Erscheinen der Antwort und während sie wächst springt nichts; die Zeile unter der eigenen Nachricht wird nicht höher als heute.
  - Prüfung: critical · Test im Browser, der misst · Nutzer
- [ ] Bei 320 Pixel und großer Schrift bricht die Zeit nicht um; ein langer Name wird zuerst gekürzt.
  - Prüfung: standard · Test im Browser
- [ ] Vorleser hören die Zeit einmal je Nachricht, mit Datum. Kopieren nimmt sie nicht mit.
  - Prüfung: standard · Komponententest

## Comments

- 27.12.2026, Feedback: Annahmen: Uhrzeit statt „vor 5 Minuten“, damit nichts laufend umspringt, und beim Agenten der Beginn der Antwort, weil der Name oben steht.
- 27.12.2026, Projektleitung: Freigegeben, nach 308, als eigener Push. 293 legt vorher die Zeile unter wartenden Nachrichten neu; 310 baut darauf auf. Der Zeitpunkt darf als feste Uhrzeit vom Rechner kommen, angezeigt in der Zeitzone des Handys; geht dessen Uhr falsch, zählt der Rechner.
- 28.12.2026, Umsetzung: Gebaut im Zweig `halt/372-310-neu`, noch nicht gepusht; Kriterien nach grüner CI. Bild: [390 und 320 px](../bilder/310-uhrzeit.png).
  - Der Rechner schickt je Nachricht seinen festgehaltenen Zeitpunkt (`at`), das Handy zeigt ihn in seiner Zeitzone. Kennt nur ein späteres Stück einer Antwort seine Zeit, steht keine da.
  - Im Browser gemessen (390 und 320 px, Deutsch und Englisch, dazu 320 px mit anderthalbfacher Schrift): Höhe und Lage aller Nachrichten sind mit und ohne Zeit gleich, die Zeile unter der eigenen Nachricht bleibt 44 px hoch. Beim Senden, beim Erscheinen und beim Wachsen der Antwort bewegt sich keine frühere Nachricht. Ein langer Name wird gekürzt, die Zeit bleibt einzeilig.
  - Grenze: Zeiten haben nur Chats, die Minimap selbst führt. Bei Sessions aus fremden Terminals bleibt die Stelle leer.
  - Offen: VoiceOver und der Blick am iPhone.
- 28.12.2026, Umsetzung: CI grün auf `eb195bc257` (Lauf 52309112127), läuft in der App. Belegt durch `message-times.test.ts`, `ChatMessage.test.ts` und `chat-history.test.ts`. Offen: 7, 8 (am Gerät ansehen) und 9 (Vorleser).
