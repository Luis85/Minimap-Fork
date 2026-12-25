# 34: Gespeicherte Felder bleiben erhalten: `stored-layout` wird offen

**What to build:** Art und Angaben eines Feldes sind offen und werden mit dem Schema der Erweiterung geprüft, die die Art anmeldet; was niemand mehr anmeldet, bleibt gespeichert und steht als „nicht verfügbar“.

**Type:** task

**Blocked by:** 03, 24

**Status:** ready-for-agent

Plan: [App-Rahmen als reine Hülle](../specs/app-rahmen-als-huelle.md) · Stufe 3 · Entscheidungen 18, 22, 51

**Anforderungen:** A10, A21

**Geteilte Dateien:** `src/shared/contract/stored-layout.ts`, `src/renderer/src/frame/layout.ts`, `frame/layout-memory.ts`.
**Hinweis (Entscheidung 76):** `viewSubjectSchema` in `src/shared/agent-api/view.ts` kennt eine geschlossene Menge dessen, was der Hauptbereich zeigt. Wird `Content` offen, führt dieses Ticket die Menge nach oder nennt unter `## Comments`, warum sie bleibt.


## Abnahmekriterien

- [ ] Das Schema in `src/shared/contract/stored-layout.ts` nimmt Felder mit unbekannter Art an und gibt sie unverändert zurück; der Hauptprozess speichert weiter nur.
  - Prüfung: critical · Unit-Test: Lesen und Schreiben einer Anordnung mit unbekannter Art verliert nichts · test
- [ ] `Content` in `frame/layout.ts` ist keine geschlossene Vereinigung von neun Arten mehr; die Angaben einer Art prüft das Schema ihrer Ansicht.
  - Prüfung: standard · Typ und Unit-Tests der Anordnung · test
- [ ] Ein Feld mit unbekannter Art oder ungültigen Angaben zeigt „nicht verfügbar“ und wird nie gelöscht; nach dem Einschalten der Erweiterung zeigt es wieder seinen Inhalt.
  - Prüfung: critical · Unit-Test vor und nach dem Anmelden · test
- [ ] Jede Anordnung aus `fixtures/` von vor der Änderung liest sich unverändert.
  - Prüfung: critical · Unit-Test über die Fixtures · test
- [ ] Gegenüber `main` ist keine `expect(`-Zeile in bestehenden Tests entfernt oder geändert, in Unit-Tests und E2E; erlaubt sind Importpfade und Mocks der Listen.
  - Prüfung: standard · `git diff main -- tests` zeigt keine entfernte oder geänderte `expect(`-Zeile · manual

## Comments

- 2026-12-24, geschnitten mit `slice-tickets` aus dem Plan „App-Rahmen als reine Hülle“.
