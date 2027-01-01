---
schema_version: 3
id: "pr-feature-session-native-clarify-8cf724e"
title: "Unklare native Chats nach Kernabsturz nur im Fenster freigeben"
stage: "in-review"
claim:
  status: "claimed"
  since: "2027-01-01T20:07:15.548Z"
collaborators: []
blocked_by: []
arbeitsstand: null
branch: "feature/session-native-clarify"
base: "feature/session-dienst"
worktree: "."
created_at: "2027-01-01T20:07:15.548Z"
updated_at: "2027-01-01T20:21:09.506Z"
github:
  number: 46
  url: "https://github.com/Luis85/Minimap-Fork/pull/46"
  node_id: "PR_kwDOWhOD9c8AAAABcKSYrA"
  state: "open"
  draft: false
  author: "Luis85"
  assignees:
    - "Luis85"
  labels:
    - "stage:in-review"
    - "claimed"
  milestone: null
  head_sha: "8d5c3098f57ab27894cd157f48c9c157c5a46d37"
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
    passing: 1
    failing: 0
    pending: 1
    skipped: 0
    failing_names: []
  additions: 177
  deletions: 23
  changed_files: 8
  commits: 1
  comments: 0
  closing_issues: []
  created_at: "2027-01-01T20:14:46Z"
  updated_at: "2027-01-01T20:14:51Z"
  closed_at: null
  merged_at: null
  merged_by: null
  synced_at: "2027-01-01T20:21:09.506Z"
---

# Unklare native Chats nach Kernabsturz nur im Fenster freigeben

`pr-feature-session-native-clarify-8cf724e` · [#46](https://github.com/Luis85/Minimap-Fork/pull/46) · Stufe: in-review

## Worum es geht

**Was** – Eine beendete oder wiedervergebene Kern-PID gibt einen unterbrochenen nativen Lauf nicht mehr frei.

**Nutzen** – Ein überlebender Agent kann noch schreiben. Das zuständige Fenster warnt vor zwei gleichzeitigen Schreibern.

**Outcome** – Ohne Bestätigung bleibt die Session gesperrt. Ein nachweislich ruhender Chat öffnet ohne Nachfrage.

**Vorhaben** – neben der Roadmap

## Tickets

[sessions/108](.scratch/sessions/issues/108-fortsetzen-anhalten-und-klaeren-im-session-dienst.md) als Nachtrag zu #30. Registerformat 1 bleibt erhalten.

## Von Hand prüfen

Einen laufenden nativen Chat nach Kernabsturz öffnen. Erst ablehnen und den gesperrten Zustand prüfen, dann im zuständigen Fenster bestätigen. Einen ruhenden Chat zum Vergleich öffnen.

## Prüfung

Regressionstest, gezielte Tests, unabhängige Gegenprüfung und `check:push`. Die CI prüft den gemeinsamen Stand.

<!-- minimap-pr: pr-feature-session-native-clarify-8cf724e -->

## Kommentare
