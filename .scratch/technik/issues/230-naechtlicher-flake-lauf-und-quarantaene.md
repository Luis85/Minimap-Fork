---
stage: build
---

# 230: Nächtlicher Flake-Lauf und Quarantäne

**What to build:** Ein Workflow, der nachts auf `main` läuft (und von Hand startbar ist), wiederholt die E2E-Fake-Stufe und `test:web` mehrfach (Anzahl als Eingabe, Vorgabe 5) auf Windows und macOS. Er schreibt eine Flake-Liste je Test (Läufe, Fehler, erste Fehlermeldung) als Artefakt und in die Zusammenfassung des Laufs. `docs/e2e-teststrategie.md` beschreibt die Quarantäne: Ein Test mit Fehlern in der Liste kommt mit Ticket in `test.fixme` (Regel `e2e/fixme-with-ticket`); `retries` bleibt 0. Ursachen-Ticket für `15-tastatur` (Windows: Überschrift „Sessions“ nach dem Vollbild-Terminal fehlt). Spec: `.scratch/technik/specs/ci-tempo.md` (Entscheidungen 6 und 8).

**Type:** task

**Status:** ready-for-agent

## Abnahmekriterien

- [ ] Ein Workflow mit `schedule` und `workflow_dispatch` wiederholt Fake-Stufe und `test:web` n-mal je System und berichtet die Flake-Liste.
- [ ] Die Auswertung ist ein Skript unter `scripts/` mit Unit-Tests.
- [ ] `docs/e2e-teststrategie.md` und `.claude/skills/testing/SKILL.md` nennen Flake-Liste und Quarantäne.
- [ ] Das Ursachen-Ticket für `15-tastatur` liegt unter `.scratch/technik/issues/`.

## Comments
