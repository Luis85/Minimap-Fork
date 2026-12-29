---
stage: verify
---

# 04: Checks als Workflow ausführen

**What to build:** Nutzer und Agenten starten einen Check oder eine Gruppe über dieselbe Operation, und die Workflow Runtime führt sie aus.

Plan: [Lokale Checks](../spec.md)

**Type:** task

**Blocked by:** 01, 02, 12

**Status:** ready-for-agent

## Hinweise

- Bauplan: [ADR 0068](../../../docs/adr/0068-checks-als-kern-erweiterung.md).
- Übersetzung nach V1.
- Die Fassung des übersetzten Workflows entsteht aus dem Inhalt von YAML-Datei und Skripten. So hängt die Freigabe am Inhalt, ohne eigenen Weg neben den Freigaben der Workflows.
- Aufgerufene Workflows findet die Runtime heute nur unter den veröffentlichten (`library.version`). Übersetzte Checks müssen dort auffindbar sein, ohne dass Dateien im Repository entstehen.
- Ausgaben gleichen Namens aus mehreren Schritten machen das Ergebnis eines Aufrufs ungewiss; eine Gruppe braucht genau ein Ergebnisfeld.

## Abnahmekriterien

- [x] Ein Check und eine Gruppe mit einer Gruppe darin laufen von Hand und stehen als Läufe in der vorhandenen Ansicht.
  - Prüfung: standard · Test mit echtem Skript · manual
  - Beleg: test · tests/unit/main/app/serve-core.checks.test.ts (echte Skripte; dieselben Läufe in `workflows.list-runs`)
- [x] Ein Workflow kann sein Ergebnis benennen; eine Gruppe in einer Gruppe hat damit einen eindeutigen Ausgang.
  - Prüfung: critical · Engine-Test · manual
  - Beleg: test · tests/unit/shared/workflows/result.test.ts, tests/unit/main/app/serve-core.checks.test.ts
- [x] Ein Skriptschritt kann den Hash seines Skripts verlangen; weicht das Skript direkt vor dem Start ab, beginnt nichts.
  - Prüfung: critical · Unit-Test · manual
  - Beleg: test · tests/unit/main/workflows/services/expected-script.test.ts
- [x] Es gibt keine neue Schrittart, keinen zweiten Runner und kein zweites Journal.
  - Prüfung: review · Durchsicht des Diffs · manual
  - Beleg: diff · src/shared/checks/workflows.ts übersetzt nur in Skriptschritt, Bedingung und Aufruf; src/main/ipc/plugins/checks/operations.ts ruft `workflows.*`
- [x] Nach einem durchgefallenen Check laufen die übrigen der Gruppe nicht und heißen „nicht gelaufen“; die Gruppe ist durchgefallen.
  - Prüfung: standard · Engine-Test · manual
  - Beleg: test · tests/unit/main/app/serve-core.checks.test.ts, tests/unit/shared/checks/results.test.ts
- [x] Ohne Freigabe läuft nichts. Ändert sich YAML-Datei oder Skript, auch das eines Checks in der Gruppe, braucht es eine neue. Erteilen kann sie nur der Mensch.
  - Prüfung: critical · Unit-Test · manual
  - Beleg: test · tests/unit/main/app/serve-core.checks.test.ts, tests/unit/shared/checks/workflows.test.ts, tests/unit/shared/plugins/checks.test.ts
- [x] `checks.list`, `checks.inspect`, `checks.run`, `checks.cancel` und `checks.results` sind Operationen der Kern-Erweiterung. Fenster, CLI und MCP rufen sie durch das Tor, ohne eigenen Code je Gesicht.
  - Prüfung: critical · Registertest des Katalogs, Aufruf über CLI und MCP · manual
  - Beleg: test · tests/unit/shared/plugins/checks.test.ts, tests/unit/main/app/serve-core.checks.test.ts (CLI und MCP)
- [x] Unter `src/main/workflows` und `src/shared/workflows` kommt das Wort Check für diese Funktion nicht vor; die Runtime kennt nur den allgemeinen Beitrag.
  - Prüfung: standard · Regeltest · manual
  - Beleg: test · tests/unit/shared/plugins/checks.test.ts
- [x] Ein Check läuft auch ohne Fenster unter `minimap serve`.
  - Prüfung: standard · Test ohne Fenster · manual
  - Beleg: test · tests/unit/main/app/serve-core.checks.test.ts

## Comments

- 2026-12-29 · Aus dem Wunsch des Nutzers geschnitten.
- 2026-12-29 · Gebaut als Kern-Erweiterung `checks` nach ADR 0068. Die Fassung folgt aus der gelesenen Definition und dem Hash der Skripte; ein Kommentar in der YAML-Datei ändert sie darum nicht. Was ein Skript selbst lädt, ist nicht im Hash. Hält ein Check in einer Gruppe an, steht auch die Gruppe auf `held` mit seinem Grund. Freigeben geht im Fenster mit dem vorhandenen Dialog „Lauf starten“; dort noch nicht von Hand geprüft.
