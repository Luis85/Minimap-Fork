---
schema_version: 3
id: "pr-feature-azure-devops-b6cf556"
title: "Azure DevOps: Backlog, Pull Requests und CI lesen"
stage: "design"
claim:
  status: "claimed"
  since: "2026-12-23T08:29:36.605Z"
collaborators: []
blocked_by: []
arbeitsstand: null
branch: "feature/azure-devops"
base: "main"
worktree: ".claude/worktrees/feature-azure-devops"
created_at: "2026-12-23T08:29:36.605Z"
updated_at: "2026-12-23T08:30:20.340Z"
github:
  number: 336
  url: "https://github.com/MichaelKayos/Minimap/pull/336"
  node_id: "PR_kwDOWAAyNc8AAAABZXoH6A"
  state: "open"
  draft: true
  author: "Luis85"
  assignees:
    - "Luis85"
  labels:
    - "claimed"
    - "stage:design"
  milestone: null
  head_sha: "77f32f08f8a988ad4d07cf971c73fcc69ec155cf"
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
    pending: 2
    skipped: 12
    failing_names: []
  additions: 56
  deletions: 0
  changed_files: 1
  commits: 1
  comments: 0
  closing_issues: []
  created_at: "2026-12-23T08:30:14Z"
  updated_at: "2026-12-23T08:30:16Z"
  closed_at: null
  merged_at: null
  merged_by: null
  synced_at: "2026-12-23T08:30:20.340Z"
---

# Azure DevOps: Backlog, Pull Requests und CI lesen

`pr-feature-azure-devops-b6cf556` · [#336](https://github.com/MichaelKayos/Minimap/pull/336) · Stufe: design

## Worum es geht

Minimap soll ein Azure-DevOps-Projekt über die az CLI anbinden, als eigene, abschaltbare Kern-Erweiterung. Das erste Inkrement liest nur: Work Items des Backlogs als Markdown in einem eigenen Ordner, dazu Pull Requests mit Policies und Pipeline-Läufen in der bestehenden PR-Ansicht. Stand: Entwurf, noch kein Produktcode.

## Tickets

- Noch keine. Sie entstehen nach dem Entwurf unter `.scratch/azure-devops/issues/`.

## Änderungen

- Neuer Bereich `.scratch/azure-devops/` mit dem Plan [Azure DevOps lesen](https://github.com/MichaelKayos/Minimap/blob/feature/azure-devops/.scratch/azure-devops/specs/azure-devops-lesen.md): Anforderungen, Entwurf, offene Fragen.

## Prüfung

- [ ] `npm run check:fast`
- [ ] `node tests/e2e/run.mjs --affected`
- [ ] `npm run quality:change`
- [ ] `CI grün` auf dem letzten Commit
- [ ] Regeln aus `DEFINITION_OF_DONE.md` erfüllt oder unten begründet

## Von Hand prüfen

- nichts

## Offen

- Der PR-Dienst und seine Datensätze kennen bisher nur GitHub. Der Entwurf klärt eine anbieterneutrale Form, die bestehende Datensätze weiter liest.
- Überschneidung mit #324 (Kontrollzentren für Git und GitHub).
- Nicht in diesem Inkrement: Schreiben von Work Items, Veröffentlichen, Kommentieren und Abschließen von Pull Requests in Azure DevOps.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

<!-- minimap-pr: pr-feature-azure-devops-b6cf556 -->

## Kommentare
