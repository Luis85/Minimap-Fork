---
stage: build
---

# 222: E2E nach dem Merge von main nachziehen

**What to build:** main hat nach dem Start der Migration Fälle unter `tests/e2e/fake/` geändert und neue angelegt. Die Änderungen gehen in die Journeys, die diese Fälle übernommen haben; die neuen Fälle zu Autopilot (`30-autopilot-start`, `31-autopilot-waechter`, `32-autopilot-dialog`) kommen in Job 07, der Fall `70-codex-terminal` in Job 03. Jobs 13 und 14: technik/220 und 221.

**Type:** task

**Blocked by:** 218

**Status:** ready-for-agent

Diffs von main an den gelöschten Specs: `git diff e6ab7522e origin/main -- tests/e2e/fake` (Merge-Basis e6ab7522e, Merge 5791be685).

## Abnahmekriterien

- [ ] Jeder Hunk von main an `tests/e2e/fake/` ist zugeordnet: übertragen in eine Journey, einen Unit-Test oder eine Hilfe unter `tests/e2e/support/`, oder bewusst nicht übertragen (etwa Diagnose-Ausgaben); die Tabelle steht unter `## Comments`.
- [ ] Die Autopilot-Fälle sind Journeys in Job 07, der Codex-Fall eine Journey in Job 03, mit Bestandstabelle und „Rot sehen“; ihre Dateien unter `tests/e2e/zu-migrieren/` sind gelöscht, der Ordner auch.
- [ ] `npm run test:e2e:parallel` und `npm run check` laufen grün; `minimumPassed` und `tests/e2e/timings.json` passen zur neuen Zahl der Fälle.

## Comments
