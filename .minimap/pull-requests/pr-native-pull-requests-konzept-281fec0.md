---
schema_version: 2
id: "pr-native-pull-requests-konzept-281fec0"
title: "Native Pull Requests – Konzept, geführter Review und 18 Tickets"
stage: null
owner: null
collaborators: []
claim:
  status: "open"
  since: null
arbeitsstand:
  branch: "codex/native-pull-requests"
  base: "main"
  worktree: null
created_at: "2026-12-18T06:02:18Z"
updated_at: "2026-12-20T14:24:13.260Z"
github:
  number: 112
  url: "https://github.com/MichaelKayos/Minimap/pull/112"
  node_id: "PR_kwDOWAAyNc8AAAABX8UmCg"
  state: "open"
  draft: false
  author: "Luis85"
  assignees: []
  labels: []
  milestone: null
  head_sha: "3054bbca828d59524258859a8567171592a30f79"
  head_repository: "MichaelKayos/Minimap"
  cross_repository: false
  maintainer_can_modify: false
  mergeable: "unknown"
  merge_state: "unknown"
  auto_merge: false
  review_decision: null
  review_requests: []
  reviews: []
  checks:
    passing: 3
    failing: 0
    pending: 0
    skipped: 10
    failing_names: []
  additions: 1571
  deletions: 0
  changed_files: 24
  commits: 1
  closing_issues: []
  updated_at: "2026-12-18T06:02:18Z"
  closed_at: null
  merged_at: null
  merged_by: null
  synced_at: "2026-12-20T14:24:13.260Z"
---

# Native Pull Requests – Konzept, geführter Review und 18 Tickets

`pr-native-pull-requests-konzept-281fec0` · [#112](https://github.com/MichaelKayos/Minimap/pull/112) · Stufe: keine

## Ziel

Pull Requests sollen sich lokal als Markdown im Projekt verfolgen lassen. Beim Anlegen eines Features kann direkt ein Worktree mit Draft entstehen. Eine GitHub-Verbindung lässt sich später ergänzen.

## Umfang

- [Spezifikation](https://github.com/MichaelKayos/Minimap/blob/codex/native-pull-requests/.scratch/native-pull-requests/spec.md) mit 39 Entscheidungen zum Lebenszyklus, zu Worktrees und zur Freigabe
- Entwurf für Dateiformat und Architektur sowie 18 Tickets in sechs Ausbaustufen
- Interaktiver Clickdummy mit drei Ansichten und zwei dokumentierten Designreviews

Alle Änderungen liegen unter `.scratch/native-pull-requests/`. Die Produktiv-App bleibt unverändert.

## So lässt sich der Ablauf prüfen

`.scratch/native-pull-requests/prototype/pr-fluss/clickdummy.html` lokal öffnen und beim CSV-Export „Geführt prüfen“ wählen. Den Fehler im Firmennamen prüfen, eine Korrektur anfordern, den neuen Stand vergleichen und die lokalen Checks starten. Nach der Freigabe bleibt der Merge eine eigene Entscheidung. Alle Aktionen sind simuliert.

## Prüfung

- `npm run format` und `git diff --cached --check` erfolgreich
- Relative Markdown-Verweise geprüft
- In Chromium alle drei Varianten bei sieben Fensterbreiten geprüft. Den geführten Ablauf mit Agentenbefund, Korrektur, Freigabe und Merge auf der aktuellen Branchbasis erneut durchgespielt.

Die visuelle Abnahme steht aus. Die vollständige App-Test-Suite wurde für diesen Konzept-PR nicht ausgeführt.

## Übergaben
