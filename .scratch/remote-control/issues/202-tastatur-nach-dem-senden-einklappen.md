---
stage: verify
---

# 202: Nach dem Senden klappen Eingabefeld und Tastatur ein

**What to build:** Wer am Handy eine Nachricht absendet, sieht danach wieder den Verlauf: Die Bildschirmtastatur geht zu, und das leere Eingabefeld wird eine Zeile.

**Type:** task

**Status:** ready-for-agent

Meldung: FB-003 · Verwandt: 52 (Eingabefeld auf jeder Seite), 74 (Rahmen der Handyseite), 79 (ein Platz für Senden und Unterbrechen)

## Anlass

Vom Nutzer am 26.12.2026: „Wenn ich eine nachricht im composer abgesendet habe, soll sich der composer und die bildschirm tastatur wieder minimieren“

**Nutzen:** Nach dem Senden will man die Antwort lesen. Heute verdeckt die Tastatur einen großen Teil des Bildschirms, bis man sie selbst schließt.

## Befund

**Belegt (im Code gelesen, Stand `861968f205`):** Der Fokus bleibt nach dem Senden absichtlich im Feld, es ist kein Versehen.

- `src/renderer/src/phone/components/composer/PhoneComposer.vue`: Der Sendeknopf nimmt dem Feld den Fokus nicht (`@mousedown.prevent`), und `submit()` setzt ihn sogar zurück ins Feld, wenn er auf dem Knopf stand. `locked` ist beschrieben als „der Fokus bleibt“.
- `src/renderer/src/phone/composables/use-visible-area.ts` rechnet damit, dass die Tastatur offen bleibt, solange eine Nachricht unterwegs ist.
- Eine Zeile hoch wird das Feld nach Ticket 52 nur leer und ohne Fokus. Mit dem Fokus fällt also beides zusammen weg.

**Vermutet:** Verlässt der Fokus beim Senden das Feld, schließt iOS die Tastatur, und das Feld klappt ein, sobald es leer ist. Am iPhone nicht geprüft.

## Abnahmekriterien

- [ ] Nach dem Tippen auf „Senden“ schließt sich die Bildschirmtastatur sofort, ohne auf die Antwort des Rechners zu warten.
  - Prüfung: standard · Komponententest, dazu am iPhone vom Homescreen · manual
- [x] Hat der Rechner die Nachricht angenommen, ist das leere Eingabefeld eine Zeile hoch, und die Navigation unten ist wieder da.
  - Prüfung: standard · Komponententest · manual
- [x] Das gilt für jedes Eingabefeld der Handyseite: Chat, neue Session, Antwort auf eine Frage, Terminal, Mindmap und Inbox.
  - Prüfung: standard · Komponententest je Eingabefeld · manual
- [x] Kommt die Nachricht nicht an, bleiben Text und Anhänge sichtbar stehen; die Tastatur geht nicht von selbst wieder auf.
  - Prüfung: standard · Komponententest · manual
- [ ] Wer am Ende des Verlaufs war, sieht nach dem Einklappen die eigene Nachricht und die beginnende Antwort. Wer weiter oben las, behält seine Stelle. Der Kopf springt nicht.
  - Prüfung: standard · Komponententest, dazu am iPhone · manual
- [x] Anhängen, Auswahl und „Unterbrechen“ schließen die Tastatur nicht. Ein zweiter Tipper auf „Senden“ schickt nichts doppelt und löst nicht „Unterbrechen“ aus.
  - Prüfung: critical · Komponententest · manual
- [ ] Der Fokus steht nach dem Senden an einer sinnvollen Stelle, sodass Vorleser nicht am Seitenanfang beginnen.
  - Prüfung: review · Komponententest, dazu VoiceOver · manual

## Comments

- 26.12.2026, Feedback: Annahmen: Gilt für alle Eingabefelder der Handyseite, nicht für den Rechner. Mit einer angeschlossenen Tastatur darf der Fokus im Feld bleiben, weil dort nichts verdeckt wird. Das Ticket ändert bewusst das bisherige Verhalten „der Fokus bleibt“; Kommentare und Tests dazu sind anzupassen.
- 26.12.2026, Projektleitung: angenommen, samt Annahmen. Ersetzt das bisherige Verhalten „der Fokus bleibt“.
- 26.12.2026, Umsetzung: Gebaut. Sofort beim Tippen auf „Senden“ geht der Fokus vom Eingabefeld auf den Inhalt der Ansicht; damit schließt sich die Tastatur, das leere Feld wird eine Zeile, und Vorleser stehen beim Inhalt. Es gilt auch für „Abzweigen“ und „Text einfügen“ am Terminal. Mit Maus oder Trackpad bleibt der Fokus wie bisher im Feld. Neu beim Lesen: Wer weiter oben im Verlauf steht, wird beim Senden nicht mehr ans Ende geholt; dafür steht der Knopf nach unten da. Tests: `tests/unit/renderer/src/phone/SendCloses.test.ts`, je Eingabefeld einer. Offen von Hand: iPhone vom Homescreen und VoiceOver.
- 26.12.2026, Umsetzung: `Entwurf grün` auf `5fe98d415e` ([Lauf 51973853913](https://github.com/MichaelKayos/Minimap/actions/runs/51973853913)) mit Unit-Tests und E2E unter Linux. Offen von Hand: iPhone vom Homescreen und VoiceOver.
