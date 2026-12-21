---
schema_version: 2
id: "pr-codex-native-pull-requests-281fec0"
title: "Native Pull Requests – Konzept, geführter Review und 18 Tickets"
stage: "refinement"
owner: null
claim:
  status: "open"
  since: null
collaborators: []
blocked_by: []
arbeitsstand: null
branch: "codex/native-pull-requests"
base: "main"
worktree: null
created_at: "2026-12-18T06:02:18Z"
updated_at: "2026-12-21T08:07:48.309Z"
github:
  number: 112
  url: "https://github.com/MichaelKayos/Minimap/pull/112"
  node_id: "PR_kwDOWAAyNc8AAAABX8UmCg"
  state: "open"
  draft: true
  author: "Luis85"
  assignees: []
  labels:
    - "stage:refinement"
  milestone: null
  head_sha: "3054bbca828d59524258859a8567171592a30f79"
  head_repository: "MichaelKayos/Minimap"
  cross_repository: false
  maintainer_can_modify: false
  mergeable: "mergeable"
  merge_state: "clean"
  auto_merge: false
  review_decision: null
  review_requests: []
  reviews: []
  checks:
    passing: 3
    failing: 0
    pending: 0
    skipped: 13
    failing_names: []
  additions: 1571
  deletions: 0
  changed_files: 24
  commits: 1
  comments: 0
  closing_issues: []
  created_at: "2026-12-18T06:02:18Z"
  updated_at: "2026-12-21T08:07:46Z"
  closed_at: null
  merged_at: null
  merged_by: null
  synced_at: "2026-12-21T08:07:48.309Z"
---

# Native Pull Requests – Konzept, geführter Review und 18 Tickets

`pr-codex-native-pull-requests-281fec0` · [#112](https://github.com/MichaelKayos/Minimap/pull/112) · Stufe: refinement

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

## Kommentare

- 2026-12-21 · Luis85 · Fortgesetzt: design, Arbeitsstand mit Haupt-Worktree und zusätzlichen Worktrees für parallele PRs, projektweite Übersicht und PR-Detailseite. Keine neuen Blocker oder Feedbackanfrage.
- 2026-12-21 · Schnellprüfung nach Merge von main (`npm run check:fast -- 3054bbca8`) fehlgeschlagen. Hauptprozess und Tests meldeten `TS2307: Cannot find module 'fast-check'`. Nach Installation der fehlenden Pakete bestand diese Typprüfung. Die Oberfläche meldete `RangeError: Maximum call stack size exceeded` in vue-tsc.
