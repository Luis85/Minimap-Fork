# 04: Checks als Workflow ausführen

**What to build:** Der Nutzer startet einen Check oder eine Gruppe von Hand, und die Workflow Runtime führt sie aus.

Plan: [Lokale Checks](../spec.md)

**Type:** task

**Blocked by:** 01, 02

**Status:** needs-triage

## Hinweise

- Übersetzung nach V1. Wartet auf die Entscheidungen V1 bis V3, V5 und V6.
- Die Fassung des übersetzten Workflows entsteht aus dem Inhalt von YAML-Datei und Skripten. So hängt die Freigabe am Inhalt, ohne eigenen Weg neben den Freigaben der Workflows.
- Aufgerufene Workflows findet die Runtime heute nur unter den veröffentlichten (`library.version`). Übersetzte Checks müssen dort auffindbar sein, ohne dass Dateien im Repository entstehen.
- Ausgaben gleichen Namens aus mehreren Schritten machen das Ergebnis eines Aufrufs ungewiss; eine Gruppe braucht genau ein Ergebnisfeld.

## Abnahmekriterien

- [ ] Ein Check und eine Gruppe mit einer Gruppe darin laufen von Hand und stehen als Läufe in der vorhandenen Ansicht.
  - Prüfung: standard · Test mit echtem Skript · manual
- [ ] Es gibt keine neue Schrittart, keinen zweiten Runner und kein zweites Journal.
  - Prüfung: review · Durchsicht des Diffs · manual
- [ ] Nach einem durchgefallenen Check laufen die übrigen der Gruppe nicht und heißen „nicht gelaufen“; die Gruppe ist durchgefallen.
  - Prüfung: standard · Engine-Test · manual
- [ ] Ohne Freigabe läuft nichts. Ändert sich YAML-Datei oder Skript, auch das eines Checks in der Gruppe, braucht es eine neue. Erteilen kann sie nur der Mensch.
  - Prüfung: critical · Unit-Test · manual
- [ ] Ein ADR hält Übersetzung und Freigabe fest.
  - Prüfung: review · ADR · manual

## Comments

- 2026-12-29 · Aus dem Wunsch des Nutzers geschnitten.
