---
stage: verify
---

# 20: Eigene Checks an einem Pull Request

**What to build:** An einem gewählten Pull Request lassen sich Checks anlegen, die nur dort gelten. Projekt-Checks stehen in jedem Pull Request und sind dort fest.

Plan: [Lokale Checks](../spec.md), E11 und E12, V9 und V12

**Type:** task

**Blocked by:** 06, 09

**Status:** ready-for-agent

## Hinweise

- Dieselbe Definition, dieselbe Übersetzung in einen Workflow, dieselbe Freigabe. Neu ist nur der Ort.
- Die Operationen `checks.*` bekommen den Pull Request als Angabe; jede Antwort nennt, ob ein Check zum Projekt oder zum Pull Request gehört.
- Zu klären vor dem Bau: Pull Requests ohne Akte oder ohne Branch auf diesem Rechner. Vorschlag: dort nur lesen und den Grund nennen.
- Ändert die Ablage der Akten, darum mit ADR.

## Abnahmekriterien

- [x] Ein Check am Pull Request läuft, zeigt sein Ergebnis dort und taucht in keinem anderen auf.
  - Prüfung: critical · Unit-Test · manual
  - Beleg: test · `tests/unit/main/app/serve-core.checks.test.ts`
- [x] Projekt-Checks stehen in jedem Pull Request. Über den Pull Request lassen sie sich weder ändern noch löschen, und kein Check dort darf ihren Namen tragen.
  - Prüfung: critical · Unit-Test · manual
  - Beleg: test · `tests/unit/main/app/serve-core.checks.test.ts`, `tests/unit/shared/checks/definitions.test.ts`
- [x] Ist der Pull Request gemergt oder geschlossen, lassen sich seine Checks nur noch lesen.
  - Prüfung: critical · Unit-Test · manual
  - Beleg: test · `tests/unit/main/app/serve-core.checks.test.ts`
- [x] Ein Agent legt Checks an und ändert sie. Einen Pflicht-Check löschen oder zur Kür machen kann er nicht.
  - Prüfung: critical · Unit-Test · manual
  - Beleg: test · `tests/unit/main/app/serve-core.checks.test.ts`

## Comments

- 2026-12-30 · Aus dem Wunsch des Nutzers geschnitten (Wortlaut in der Spec, E11 bis E15). V9 bis V12 am selben Tag angenommen.
- 2026-12-30 · Gebaut für Agenten. `pull` nennt bei `checks.*` den Pull Request; gemeint ist der Ordner, in dem sein Branch ausgecheckt ist, sonst heißt es `no-branch`. Offen: Von selbst starten sie noch nicht (`on` ist dort nicht erlaubt), und der Schutz der Pflicht gilt nur über Minimap; eine Änderung direkt im Branch steht im Diff. Das ADR zur Ablage fehlt noch.
