---
schema_version: 3
id: "pr-feature-dateien-94-4945221"
title: "Dateien schreiben, löschen und Fassungen verwalten (dateien/94)"
stage: "in-development"
claim:
  status: "claimed"
  since: "2027-01-02T06:09:49.770Z"
collaborators: []
blocked_by: []
arbeitsstand: null
branch: "feature/dateien-94"
base: "feature/session-dienst"
worktree: ".claude/worktrees/feature-dateien-94"
created_at: "2027-01-02T06:09:49.770Z"
updated_at: "2027-01-02T07:12:17.253Z"
github:
  number: 57
  url: "https://github.com/Luis85/Minimap-Fork/pull/57"
  node_id: "PR_kwDOWhOD9c8AAAABcQNy5g"
  state: "open"
  draft: true
  author: "Luis85"
  assignees:
    - "Luis85"
  labels:
    - "stage:in-development"
    - "claimed"
  milestone: null
  head_sha: "2c8ed6c023ae511fb710e808dee1d610cfd03e23"
  head_repository: "Luis85/Minimap-Fork"
  cross_repository: false
  maintainer_can_modify: false
  mergeable: "mergeable"
  merge_state: "clean"
  auto_merge: false
  review_decision: null
  review_requests: []
  reviews: []
  checks:
    passing: 11
    failing: 0
    pending: 0
    skipped: 11
    failing_names: []
  additions: 1608
  deletions: 202
  changed_files: 62
  commits: 19
  comments: 0
  closing_issues: []
  created_at: "2027-01-02T06:10:11Z"
  updated_at: "2027-01-02T07:12:07Z"
  closed_at: null
  merged_at: null
  merged_by: null
  synced_at: "2027-01-02T07:12:17.253Z"
---

# Dateien schreiben, löschen und Fassungen verwalten (dateien/94)

`pr-feature-dateien-94-4945221` · [#57](https://github.com/Luis85/Minimap-Fork/pull/57) · Stufe: in-development

## Worum es geht

**Was:** Die sechs Schreibwege aus der Dateivorschau und dem Explorer nutzen elf Operationen der Agenten-API 1.29.

**Nutzen:** Fenster, CLI und Agenten nutzen dieselben Dienste für Dateien, Bilder, Diagramme, Fassungen und Prüfnotizen.

**Outcome:** Berechtigte Aufrufer können ohne Fenster im eigenen Ordner arbeiten. Ein veralteter Stand löst einen Konflikt aus, auch wenn die Datei inzwischen gelöscht wurde.

**Vorhaben:** Minimap rund machen

## Tickets

- [dateien/94](https://github.com/Luis85/Minimap-Fork/blob/feature/dateien-94/.scratch/dateien/issues/94-dateien-schreiben-speichern-loeschen-fassungen-und-pruefnoti.md) baut auf #55 in #30 auf.

## Von Hand prüfen

Eine Datei in zwei Projekten unter demselben Namen anlegen. Den Stand in einem Projekt ändern und mit veraltetem Hash speichern. Die Änderung muss erhalten bleiben.

## Änderungen

- [Zielarchitektur, Schritt 9, Gruppe D3](https://github.com/Luis85/Minimap-Fork/blob/feature/dateien-94/.scratch/architecture/research/einordnung/a-dateien.md) trennt Lesen und Öffnen von Fassungen (`see`) von Dateiänderungen (`control`).
- Neue Dateien erfordern `expectedHash: null`. Nur ein ausdrückliches `overwrite` übergeht den Vergleich. Die Wiederherstellung sichert den Entwurf und liefert Text zurück.
- Der Aufrufer bestimmt die Rolle bei Prüfnotizen. Ein Minimap-Agent darf nur den Status `review` setzen.
- Zugriffsschutz gilt auch für übergeordnete Ordner und den Papierkorb. Ein Abbruch verhindert weitere Löschungen.
- [CLI-Beispiele](https://github.com/Luis85/Minimap-Fork/blob/feature/dateien-94/docs/howto/neue-operation-der-agenten-api.md) erläutern die JSON-Eingabe über stdin. Die lokale Verbindung bleibt auf 8 MiB je Anfrage begrenzt.

## Prüfung

- [x] Fenster und CLI mit zwei Umgebungen
- [x] Berechtigungen, Pfadgrenzen, Konflikte und Abbruch
- [x] Qualitätsvergleich zur Basis und Architekturgrenzen
- [x] [Entwurfsprüfung auf GitHub](https://github.com/Luis85/Minimap-Fork/actions/runs/53261228153)

## Offen

Die Entwurfsprüfung auf Linux hat bestanden, einschließlich aller 342 E2E-Tests. Der Lasttest mit 20 Sessions war lokal rot und in der vollständigen CI-Stufe grün. Die lokalen Doppelläufe wurden nach dem grünen CI-Ergebnis beendet. Der PR bleibt im Entwurf. Die plattformübergreifende Prüfung und die Freigabe zur Integration stehen aus.

<!-- minimap-pr: pr-feature-dateien-94-4945221 -->

## Kommentare
