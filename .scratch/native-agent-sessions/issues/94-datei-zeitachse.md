---
references: ["docs/harness-details.md","src/shared/harness/turns.ts"]
---

# 94: Änderungen einer Datei über mehrere Sessions verfolgen

**What to build:** Zeige für eine Datei, welche Aufträge sie verändert haben und welche Commits dazu belegt sind.

**Type:** task

**Status:** needs-triage

**Priorität:** P0

## Abnahmekriterien

- [ ] Die Zeitachse führt von einem Dateipfad zu Session, Zug und geprüftem Diff, auch nach Neustart und jenseits der ersten 100 Züge.
- [ ] Gleiche Pfade in anderen Projekten bleiben getrennt. Umbenennungen verbinden nur belegte Vorgänger.
- [ ] Die Ansicht unterscheidet bestätigte Commit-Zuordnung, Session-Bezug und reine Pfadbeobachtung. Ein Sprung zurück erhält die Auswahl.

## Comments
