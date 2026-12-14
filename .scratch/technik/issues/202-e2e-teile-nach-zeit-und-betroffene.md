# 202: E2E-Teile nach Zeit und betroffene Dateien aus dem Diff

**What to build:** `tests/e2e/parallel.mjs` teilt die erste Stufe nach gemessener Dauer statt nach Fallzahl, und ein Agent bekommt aus seinem Diff die Spec-Dateien, die seine Änderung berühren.

**Type:** task

**Status:** needs-triage

## Kontext

Im parallelen Lauf braucht der längste Teil 6:44, der kürzeste 3:38. Ausgeglichen wären es etwa 5 Minuten. Heute wählt ein Agent die Dateien mit `--files=` von Hand. Siehe [e2e-messung.md](../research/e2e-messung.md).

## Abnahmekriterien

- [ ] Die Teile werden aus den zuletzt gemessenen Zeiten gebildet; ohne Messung gilt die heutige Teilung.
- [ ] Eine Zuordnung von Bereichen unter `src/` zu Spec-Dateien liefert für einen Diff die betroffenen Dateien; ohne Treffer läuft der Kern.
- [ ] Unit-Tests für Teilung und Zuordnung; Laufzeit vorher und nachher gemessen.

## Comments
