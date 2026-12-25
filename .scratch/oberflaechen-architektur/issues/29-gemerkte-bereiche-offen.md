# 29: Gemerkte Bereiche bleiben erhalten: `sidebarTabs` und `ribbonOrder`

**What to build:** Ein gemerkter Bereich, den keine Erweiterung mehr anmeldet, bleibt im gespeicherten Wert, zeigt keinen Knopf und kommt mit seiner Erweiterung wieder.

**Type:** task

**Blocked by:** 21

**Status:** ready-for-agent

Plan: [App-Rahmen als reine Hülle](../specs/app-rahmen-als-huelle.md) · Stufe 2 · Entscheidungen 18, 50

**Anforderungen:** A10, A21

**Geteilte Dateien:** `src/shared/settings.ts`.
**Wartet auf:** app-rahmen/134 aus Pull Request #369 und den Abgleich danach: Das Ticket zieht `sidebarTabs` aus `settings.json` um; dieses Ticket öffnet das Schema am neuen Ort. `ribbonOrder` ist eine Einstellung; hat app-rahmen/120 sie beim Bau schon zur Definition gemacht, öffnet dieses Ticket das Schema dort (Entscheidung 76).


## Abnahmekriterien

- [ ] Das Schema für `sidebarTabs` und `ribbonOrder` in `src/shared/settings.ts` nimmt unbekannte Bereiche an und gibt sie unverändert zurück; der Hauptprozess speichert weiter nur.
  - Prüfung: critical · Unit-Test: Lesen und Schreiben mit einem unbekannten Bereich verliert nichts · test
- [ ] Ein unbekannter Bereich zeigt keinen Knopf im Ribbon und keinen Reiter; nach dem Einschalten seiner Erweiterung steht er an seinem alten Platz.
  - Prüfung: standard · Unit-Test der Reihenfolge vor und nach dem Anmelden · test
- [ ] Ein gespeicherter Stand von vor der Änderung liest sich unverändert.
  - Prüfung: critical · Unit-Test mit einem Stand aus `fixtures/` · test
- [ ] Gegenüber `main` ist keine `expect(`-Zeile in bestehenden Tests entfernt oder geändert, in Unit-Tests und E2E; erlaubt sind Importpfade und Mocks der Listen.
  - Prüfung: standard · `git diff main -- tests` zeigt keine entfernte oder geänderte `expect(`-Zeile · manual

## Comments

- 2026-12-24, geschnitten mit `slice-tickets` aus dem Plan „App-Rahmen als reine Hülle“.
