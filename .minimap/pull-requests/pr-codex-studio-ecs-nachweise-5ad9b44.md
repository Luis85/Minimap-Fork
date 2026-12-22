---
schema_version: 3
id: "pr-codex-studio-ecs-nachweise-5ad9b44"
title: "Studio – gespeicherte Prüfspur mit der gewählten Markierungsregel vergleichen"
stage: "in-development"
claim:
  status: "claimed"
  since: "2026-12-22T10:51:13.386Z"
collaborators: []
blocked_by: []
arbeitsstand: null
branch: "codex/studio-ecs-nachweise"
base: "main"
worktree: null
created_at: "2026-12-22T10:51:13.386Z"
updated_at: "2026-12-22T10:56:50.063Z"
github:
  number: 317
  url: "https://github.com/MichaelKayos/Minimap/pull/317"
  node_id: "PR_kwDOWAAyNc8AAAABZBJVLA"
  state: "open"
  draft: true
  author: "Luis85"
  assignees:
    - "Luis85"
  labels:
    - "claimed"
    - "stage:in-development"
  milestone: null
  head_sha: "3d7ad20066eb4c95e9bf37744abdd94d4ec229ef"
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
    passing: 5
    failing: 0
    pending: 4
    skipped: 23
    failing_names: []
  additions: 52
  deletions: 0
  changed_files: 1
  commits: 1
  comments: 0
  closing_issues: []
  created_at: "2026-12-22T10:51:41Z"
  updated_at: "2026-12-22T10:56:48Z"
  closed_at: null
  merged_at: null
  merged_by: null
  synced_at: "2026-12-22T10:56:50.063Z"
---

# Studio – gespeicherte Prüfspur mit der gewählten Markierungsregel vergleichen

`pr-codex-studio-ecs-nachweise-5ad9b44` · [#317](https://github.com/MichaelKayos/Minimap/pull/317) · Stufe: in-development

## Worum es geht

Bei einer geänderten Regel möchte ich wissen, was aus einem früheren Beispiel wird. Das Studio prüft die gespeicherte Entscheidung und wertet die ausgewählte Abstandskopie mit denselben Fakten aus. Es zeigt auch einen Wechsel der Trefferzeile bei gleichem Ergebnis.

## Tickets

- `.scratch/studio-ecs/issues/66-spurvergleich.md` in Arbeit
- Vorarbeit für 59. Die projektweite Nachweisgültigkeit bleibt offen.

## Änderungen

Abgleich aller 36 verbleibenden Aufträge mit main und offenen PRs. Lokaler Vergleich in der vorhandenen Wiedergabe ohne Aktivierung oder Schreibzugriff.

## Prüfung

- Vier gezielte Tests zur Wiedergabe und zum Vergleich unter Windows bestanden.
- `npm run build:e2e` und Electron-Journey `regelentwurf` unter Windows bestanden.
- [Implementierungsplan](https://github.com/MichaelKayos/Minimap/blob/codex/studio-ecs-nachweise/.scratch/studio-ecs/specs/autopilot.md) und [Abgleich der Restaufträge](https://github.com/MichaelKayos/Minimap/blob/codex/studio-ecs-nachweise/.scratch/studio-ecs/research/abgleich-317.md).

## Von Hand prüfen

Bei 95 und 64 Punkten mit Schlüssel und Abstand 32 eine Spur anlegen. Abstand auf 30 setzen und die gespeicherten Eingaben prüfen. Die gespeicherte Entscheidung bleibt mehrdeutig, die gewählte Regel ordnet zu.

## Offen

Ein gleiches Ergebnis für eine Probe belegt keine allgemeine Gleichwertigkeit. Keine automatische Abnahme.

<!-- minimap-pr: pr-codex-studio-ecs-nachweise-5ad9b44 -->

## Kommentare
