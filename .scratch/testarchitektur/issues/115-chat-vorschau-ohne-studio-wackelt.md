# 115: E2E „App-Vorschau ohne Design-Studio“ wackelt unter Linux

**What to build:** Geklärt ist, warum das Fenster bei abgeschaltetem Design-Studio manchmal noch dessen Kanäle aufruft; der Fall ist danach verlässlich.

**Type:** bug

**Status:** needs-triage

## Befund

CI-Lauf 52410753798 im Fork, Commit `eb89089e97`, „Linux / Electron (3/3)“: `jobs/16-minimap-einstellen/chat-vorschau-ohne-studio.e2e.mjs:77`, „Mit abgeschaltetem Design-Studio lädt die App-Vorschau eines Chats die lokale Seite“. Im Protokoll stehen vier Fehler „No handler registered“ für `studio-design-systems.show`, `studio-notes.show`, `studio-handoffs.show` und `studio-check.show`. Einzeln wiederholt war der Fall grün.

Ursache offen. Naheliegend ist ein Wettlauf beim Abschalten: Der Hauptprozess nimmt die Kanäle weg, bevor das Fenster den Bereich schließt. Dann sähe der Nutzer kurz einen Fehler, und es läge nicht nur am Test.

## Abnahmekriterien

- [ ] Die Ursache ist benannt, mit einem Test, der sie verlässlich zeigt.
  - Prüfung: standard · Test vor der Behebung rot · manual
- [ ] Beim Abschalten einer Erweiterung mit offenem Bereich entsteht kein Fehler im Protokoll.
  - Prüfung: critical · Der E2E-Fall, 20-mal in Folge grün · manual

## Comments

- 2026-12-29, angelegt vom Delivery Manager.
- 2027-01-02: Wieder rot im Nachtlauf 53228305525 auf `cf634144f8`, Linux 3/3, `chat-vorschau-ohne-studio.e2e.mjs:79`, „No handler registered for 'studio-check.show'“, einzeln grün. Höher einordnen: „CI grün“ hängt an Linux, der Fall kann jede Lieferung aufhalten.
