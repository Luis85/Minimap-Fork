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
updated_at: "2027-01-02T06:10:32.772Z"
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
  head_sha: "579062edd72a5551b6f53767e562ee118bab5da9"
  head_repository: "Luis85/Minimap-Fork"
  cross_repository: false
  maintainer_can_modify: false
  mergeable: "mergeable"
  merge_state: "unstable"
  auto_merge: false
  review_decision: null
  review_requests: []
  reviews: []
  checks:
    passing: 0
    failing: 0
    pending: 1
    skipped: 0
    failing_names: []
  additions: 58
  deletions: 0
  changed_files: 1
  commits: 1
  comments: 0
  closing_issues: []
  created_at: "2027-01-02T06:10:11Z"
  updated_at: "2027-01-02T06:10:31Z"
  closed_at: null
  merged_at: null
  merged_by: null
  synced_at: "2027-01-02T06:10:32.772Z"
---

# Dateien schreiben, löschen und Fassungen verwalten (dateien/94)

`pr-feature-dateien-94-4945221` · [#57](https://github.com/Luis85/Minimap-Fork/pull/57) · Stufe: in-development

## Worum es geht

**Was:** Die sechs Schreibwege aus der Dateivorschau und dem Explorer werden an die Agenten-API angebunden.

**Nutzen:** Fenster, CLI und Agenten nutzen dieselben Dienste für Dateien, Bilder, Diagramme, Fassungen und Prüfnotizen.

**Outcome:** Berechtigte Aufrufer können ohne Fenster im eigenen Ordner arbeiten. Fremde Änderungen und geschützte Dateien bleiben geschützt.

**Vorhaben:** Minimap rund machen

## Tickets

- [dateien/94](https://github.com/Luis85/Minimap-Fork/blob/22b4b5ae38e1e36a213f50f678efc10a136f4895/.scratch/dateien/issues/94-dateien-schreiben-speichern-loeschen-fassungen-und-pruefnoti.md) baut auf #55 in #30 auf.

## Von Hand prüfen

Eine Datei in zwei Projekten unter demselben Namen anlegen. Den Stand in einem Projekt ändern und mit veraltetem Hash speichern. Die Änderung muss erhalten bleiben.

## Änderungen

Entwurf auf Basis von #30. Zielarchitektur Schritt 9, Gruppe D3.

## Prüfung

- [ ] Fenster und CLI mit zwei Umgebungen
- [ ] Berechtigungen, Pfadgrenzen, Konflikte und Abbruch
- [ ] Automatisierte Prüfungen

## Offen

Implementierung und Prüfung laufen.

<!-- minimap-pr: pr-feature-dateien-94-4945221 -->

## Kommentare
