# 75: `check` meldet veraltete Belege

**What to build:** `check` sagt, welche Belege einer Diagrammdatei seit ihrer `revision` ins Leere zeigen oder auf geändertem Code stehen, damit ein Diagramm nicht unbemerkt veraltet.

**Type:** task

**Status:** needs-triage

Plan: [Diagramme ohne laufende App](../specs/diagramme-ohne-app.md). Auftrag des Nutzers vom 24. Dezember 2026.

## Abnahmekriterien

- [ ] `check` nennt jeden Beleg, dessen Datei sich seit der `revision` geändert hat, mit Diagramm, Teil und Stelle.
- [ ] Ist die `revision` im Klon unbekannt (etwa bei flachem Klon) oder gibt es kein Git, sagt `check` das, statt die Belege für aktuell zu erklären.
- [ ] Die Zustände kommen aus `src/shared/interactions/c4/evidence.ts`; es gibt keine zweite Regel dafür.
- [ ] Die CI prüft die Beispielstory `docs/diagramme/minimap.diagrams.json`.
