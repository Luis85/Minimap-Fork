---
schema_version: 3
id: "pr-feature-user-feedback-de353ec"
title: "User Feedback"
stage: "design"
claim:
  status: "claimed"
  since: "2026-12-26T14:33:20.727Z"
collaborators: []
blocked_by: []
arbeitsstand: null
branch: "feature/user-feedback"
base: "feature/remote-sitemap"
worktree: ".claude/worktrees/feature-user-feedback"
created_at: "2026-12-26T14:33:20.727Z"
updated_at: "2026-12-26T14:48:08.125Z"
github:
  number: 390
  url: "https://github.com/MichaelKayos/Minimap/pull/390"
  node_id: "PR_kwDOWAAyNc8AAAABaYMwmg"
  state: "open"
  draft: true
  author: "Luis85"
  assignees:
    - "Luis85"
  labels:
    - "claimed"
    - "stage:design"
  milestone: null
  head_sha: "617f36f6ee711e1fe65fb615534e646a712feff4"
  head_repository: "MichaelKayos/Minimap"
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
  additions: 694
  deletions: 0
  changed_files: 7
  commits: 1
  comments: 0
  closing_issues: []
  created_at: "2026-12-26T14:47:55Z"
  updated_at: "2026-12-26T14:47:57Z"
  closed_at: null
  merged_at: null
  merged_by: null
  synced_at: "2026-12-26T14:48:08.125Z"
---

# User Feedback

`pr-feature-user-feedback-de353ec` · [#390](https://github.com/MichaelKayos/Minimap/pull/390) · Stufe: design

## Worum es geht

**Was:** „Feedback“ öffnet auf dem Handy einen eigenen Chat. Der Agent fragt bei Bedarf nach, formuliert Titel und Beschreibung und legt nach Bestätigung ein öffentliches Issue in [MichaelKayos/Minimap](https://github.com/MichaelKayos/Minimap/issues) an.

**Nutzen:** Eine Beobachtung lässt sich direkt dort festhalten, wo sie auftritt. Der bisherige Chat und seine Eingabe bleiben erhalten. Vor dem Senden ist sichtbar, was andere lesen können.

**Outcome:** Annahme – ein Nutzer kann eine Idee oder ein Problem vom Handy aus als nachvollziehbares Issue einreichen und anschließend zur vorherigen Arbeit zurückkehren.

![Vorschau des öffentlichen Minimap-Issues auf dem Handy mit bearbeitbarem Titel und Text](https://raw.githubusercontent.com/MichaelKayos/Minimap/73f8e853179967808579b9dea101decae061f895/preview390.png)

**Vorhaben:** Von unterwegs weiterarbeiten

**Basis im Umsetzungsstack:** #386 (feature/remote-sitemap).

## Tickets

Designrunde vor dem Ticketschnitt. [Konzept und Abnahme A1–A6](https://github.com/MichaelKayos/Minimap/blob/feature/user-feedback/.scratch/remote-control/specs/user-feedback.md) · [Clickdummy und Anleitung](https://github.com/MichaelKayos/Minimap/tree/feature/user-feedback/.scratch/remote-control/prototype/user-feedback)

## Von Hand prüfen

- Im Projektchat eine Nachricht anfangen. „Feedback“ öffnen, das Beispiel „Problem melden“ senden und die Rückfrage beantworten.
- Den Titel ändern, zum Feedback-Chat zurückgehen und den Entwurf erneut öffnen. Die Korrektur bleibt erhalten.
- Veröffentlichung simulieren und zum Projekt zurückkehren. Die angefangene Nachricht bleibt im Projektchat.
- Ohne GitHub-Verbindung den Entwurf behalten. Nach einer ausgebliebenen Bestätigung den Status prüfen.

## Offen

Den Einstieg im Chatkopf, die Freigabe und das verwendete GitHub-Konto vor der Umsetzung abstimmen.

## Änderungen

<details>
<summary>Für Reviewer</summary>

- Der Clickdummy kombiniert den vorhandenen Minimap-Kopf mit Nuxt UI gemäß #386. Die Bibliothek wird nur für den Prototyp gebaut.
- Der Entwurf trennt den Feedback-Agenten vom Projekt und begrenzt das Ziel der Veröffentlichung auf das Minimap-Repository.
- Der PR enthält Konzept und Simulation. Ein Revert hat keine Auswirkungen auf die laufende App.

</details>

## Prüfung

Im Browser bei 320, 390 und 1040 Pixeln durchgespielt. Fehlende Anmeldung, unklare Zustellung und lange Beschreibung separat geprüft. Der Clickdummy sendet keine Daten an GitHub und erzeugt keine echten Issues.

<!-- minimap-pr: pr-feature-user-feedback-de353ec -->

## Kommentare
