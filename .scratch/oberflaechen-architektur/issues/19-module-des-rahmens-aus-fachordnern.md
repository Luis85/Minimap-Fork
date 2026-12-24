# 19: Module des Rahmens aus Fachordnern holen

**What to build:** Module, die Zustand oder Verhalten der Hülle halten, aber in einem Fachordner liegen, ziehen in den Rahmen oder nach gemeinsam.

**Type:** task

**Blocked by:** 17

**Status:** ready-for-agent

Plan: [App-Rahmen als reine Hülle](../specs/app-rahmen-als-huelle.md) · Stufe 0 · Entscheidungen 39, 60

**Anforderungen:** A1, A21

Nicht hier: `explorer/file-drag.ts` (5 Importe aus Ablagezonen) zieht mit dem bestehenden Ticket 07 um; darauf wartet erst Ticket 63.

## Abnahmekriterien

- [ ] `sessions/split-view.ts` (Geometrie der Felder, 5 Importe aus dem Rahmen) und `terminal/alt-alone.ts` (Alt allein öffnet das App-Menü) liegen unter `src/renderer/src/frame/`, mit gespiegelten Tests.
  - Prüfung: standard · Importe aus dem Rahmen in `sessions/split-view` und `terminal/alt-alone`: 0 · manual
- [ ] `explorer/fuzzy.ts` (7 von 9 Importeuren in der Suche) liegt dort, wo Suche und Explorer es ohne Import eines Bereichs erreichen.
  - Prüfung: standard · Importe aus `search` in `explorer/fuzzy`: 0 · manual
- [ ] Die Erlaubnisliste aus Ticket 17 ist um diese Einträge kürzer.
  - Prüfung: standard · Diff der Erlaubnisliste zeigt nur Streichungen · test
- [ ] Gegenüber `main` ist keine `expect(`-Zeile in bestehenden Tests entfernt oder geändert, in Unit-Tests und E2E; erlaubt sind Importpfade und Mocks der Listen.
  - Prüfung: standard · `git diff main -- tests` zeigt keine entfernte oder geänderte `expect(`-Zeile · manual

## Comments

- 2026-12-24, geschnitten mit `slice-tickets` aus dem Plan „App-Rahmen als reine Hülle“.
