---
schema_version: 3
id: "pr-feature-diagramme-ohne-app-a6ac384"
title: "Systemkontext-Diagramm ohne laufende App"
stage: "design"
claim:
  status: "claimed"
  since: "2026-12-23T17:08:22.091Z"
collaborators: []
blocked_by: []
arbeitsstand: null
branch: "feature/diagramme-ohne-app"
base: "main"
worktree: ".claude/worktrees/feature-diagramme-ohne-app"
created_at: "2026-12-23T17:08:22.091Z"
updated_at: "2026-12-23T17:11:30.134Z"
github:
  number: 342
  url: "https://github.com/MichaelKayos/Minimap/pull/342"
  node_id: "PR_kwDOWAAyNc8AAAABZheWWQ"
  state: "open"
  draft: true
  author: "Luis85"
  assignees:
    - "Luis85"
  labels:
    - "claimed"
    - "stage:design"
  milestone: null
  head_sha: "3a0cf701ead5e5bba3a02c20f28a244d3754365e"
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
    passing: 1
    failing: 0
    pending: 1
    skipped: 18
    failing_names: []
  additions: 54
  deletions: 0
  changed_files: 1
  commits: 1
  comments: 0
  closing_issues: []
  created_at: "2026-12-23T17:09:25Z"
  updated_at: "2026-12-23T17:09:28Z"
  closed_at: null
  merged_at: null
  merged_by: null
  synced_at: "2026-12-23T17:11:30.134Z"
---

# Systemkontext-Diagramm ohne laufende App

`pr-feature-diagramme-ohne-app-a6ac384` · [#342](https://github.com/MichaelKayos/Minimap/pull/342) · Stufe: design

# Systemkontext-Diagramm ohne laufende App

`pr-feature-diagramme-ohne-app-a6ac384` · noch nicht auf GitHub · Stufe: design

## Worum es geht

Wer ein unbekanntes Projekt klont, lässt sich von seinem Agenten ein Systemkontext-Diagramm als Bild zeigen, ohne Minimap zu starten oder das Projekt zu bauen. Der Agent schreibt das C4-Modell; Prüfen, Anordnen und Zeichnen übernimmt der vorhandene Kern aus `src/shared/interactions/c4/`. Zuerst entsteht das neue Layout für den Systemkontext als Clickdummy.

## Tickets

- agent-driven-interactions/69: Layout des Systemkontexts als Clickdummy

## Änderungen

- Clickdummy `agent-driven-interactions/systemkontext` und Plan `specs/diagramme-ohne-app.md`; noch kein Code unter `src/`

## Prüfung

- [ ] `npm run check:fast`
- [ ] `node tests/e2e/run.mjs --affected`
- [ ] `npm run quality:change`
- [ ] `CI grün` auf dem letzten Commit
- [ ] Regeln aus `DEFINITION_OF_DONE.md` erfüllt oder unten begründet

## Von Hand prüfen

-

## Offen

- Layout annehmen, danach CLI, PNG, Quellenregel und Skill schneiden

## Kommentare

🤖 Generated with [Claude Code](https://claude.com/claude-code)

<!-- minimap-pr: pr-feature-diagramme-ohne-app-a6ac384 -->

## Kommentare
