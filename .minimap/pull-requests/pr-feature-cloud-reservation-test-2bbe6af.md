---
schema_version: 3
id: "pr-feature-cloud-reservation-test-2bbe6af"
title: "Cloud-Terminaltests an den gemeinsamen Session-Dienst anbinden"
stage: "in-review"
assignees:
  - "Luis85"
collaborators: []
claim:
  status: "claimed"
  since: "2027-01-01T17:14:55.483Z"
blocked_by: []
arbeitsstand: null
branch: "feature/cloud-reservation-test"
base: "feature/session-dienst"
worktree: "."
created_at: "2027-01-01T17:14:55.483Z"
updated_at: "2027-01-01T17:14:55.483Z"
github: null
---

# Cloud-Terminaltests an den gemeinsamen Session-Dienst anbinden

`pr-feature-cloud-reservation-test-2bbe6af` · noch nicht auf GitHub · Stufe: in-review

## Worum es geht

**Was** – Die Cloud-Terminaltests verwenden die gemeinsame Startreservierung aus #32.

**Nutzen** – Die Tests auf #30 prüfen die CLI-Argumente auch nach der Zusammenführung von #31, #32, #35 und #37.

**Outcome** – Bei einer abgelehnten Reservierung öffnet sich für keine der fünf Cloud-Aktionen eine Shell.

**Vorhaben** – neben der Roadmap

## Tickets

Integrationsnachtrag zum [fehlgeschlagenen Lauf auf #30](https://github.com/Luis85/Minimap-Fork/actions/runs/53168947109/job/164648982589).

## Von Hand prüfen

Die fünf Fälle in `cloud-terminal.test.ts` vergleichen. Die Tests verwenden keine echten Abo-Aufträge.

## Offen

Keine Änderung am Produktivcode.

## Änderungen

Die Testumgebung nutzt `testPreparation()` wie die benachbarten Terminaltests. Die Ablehnung wird vor dem Öffnen der Shell geprüft.

## Prüfung

Gezielte Tests für den Direktstart und den Session-Dienst sowie die GitHub-Prüfungen.

## Kommentare
