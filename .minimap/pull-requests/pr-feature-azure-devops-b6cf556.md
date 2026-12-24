---
schema_version: 3
id: "pr-feature-azure-devops-b6cf556"
title: "Azure DevOps: Backlog, Pull Requests und CI lesen"
stage: "in-development"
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
updated_at: "2026-12-23T10:04:08.080Z"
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
    - "stage:in-development"
  milestone: null
  head_sha: "af02b08a61e53146dae2c96d334fede700d10be7"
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
    passing: 1
    failing: 0
    pending: 1
    skipped: 11
    failing_names: []
  additions: 2346
  deletions: 0
  changed_files: 29
  commits: 13
  comments: 0
  closing_issues: []
  created_at: "2026-12-23T08:30:14Z"
  updated_at: "2026-12-23T10:04:03Z"
  closed_at: null
  merged_at: null
  merged_by: null
  synced_at: "2026-12-23T10:04:08.080Z"
---

# Azure DevOps: Backlog, Pull Requests und CI lesen

`pr-feature-azure-devops-b6cf556` · [#336](https://github.com/MichaelKayos/Minimap/pull/336) · Stufe: in-development

## Worum es geht

Minimap soll ein Azure-DevOps-Projekt über die az CLI anbinden, als eigene, abschaltbare Kern-Erweiterung. Work Items des Backlogs liest es als Markdown in einen eigenen Ordner. Pull Requests samt CI sollen sich in der bestehenden PR-Ansicht wie die von GitHub verhalten, auch beim Veröffentlichen, Kommentieren und Mergen. Stand: Verbindung und Backlog (Tickets 02 bis 05) sind gebaut; 03 bis 05 warten auf die Abnahme, bei 02 fehlen zwei Nachweise. Pull Requests und CI sind noch nicht gebaut. Am echten Dienst ist nichts geprüft.

## Tickets

- `.scratch/azure-devops/issues/01-clickdummy.md` fertig, vom Nutzer abgenommen
- `.scratch/azure-devops/issues/02-verbinden.md` gebaut, offen: macOS und Windows, englische Seite
- `.scratch/azure-devops/issues/03-backlog-abrufen.md` gebaut, zur Abnahme
- `.scratch/azure-devops/issues/04-backlog-aktualisieren.md` gebaut, zur Abnahme
- `.scratch/azure-devops/issues/05-backlog-seite.md` gebaut, zur Abnahme
- `.scratch/azure-devops/issues/09-pr-plattform.md` offen, gemeinsamer PR-Teil für GitHub und Azure DevOps
- `.scratch/azure-devops/issues/12-pr-abgleich-ohne-sperre.md` offen
- `.scratch/azure-devops/issues/06-pull-requests.md` offen
- `.scratch/azure-devops/issues/07-checks.md` offen
- `.scratch/azure-devops/issues/10-koppeln-und-kommentieren.md` offen
- `.scratch/azure-devops/issues/11-veroeffentlichen-und-mergen.md` offen
- `.scratch/azure-devops/issues/08-echtes-projekt.md` offen, braucht ein Testprojekt

## Änderungen

- Bereich `.scratch/azure-devops/`: Plan, Recherche zur az CLI und acht Tickets.
- Clickdummy `.scratch/azure-devops/prototype/azure-devops-lesen/`: Verbinden, Backlog-Seite, Azure-PRs.
- Kern-Erweiterung „Azure DevOps“ (`src/*/azure-devops/`, Adapter `src/main/adapters/azure-cli/`): Verbinden, Backlog abrufen und aktualisieren, Liste.
- `docs/adr/0050-azure-devops-lesen-ueber-die-az-cli.md`, angenommen; `docs/adr/0052-pull-requests-ueber-eine-plattform.md`, vorgeschlagen.

## Prüfung

- [ ] `npm run check:fast`
- [ ] `node tests/e2e/run.mjs --affected`
- [ ] `npm run quality:change`
- [ ] `CI grün` auf dem letzten Commit
- [ ] Regeln aus `DEFINITION_OF_DONE.md` erfüllt oder unten begründet

## Von Hand prüfen

- nichts

## Offen

- Die Gates G1 bis G5 sind nicht erfüllt. Das zweite unabhängige Review fand keinen P0, aber 9 P1; sie sind im Entwurf bearbeitet, aber nicht erneut geprüft. Ein Nutzer mit Azure-Projekt fehlt.
- Pull Requests: Das dritte Review fand 1 P0 und 9 P1; sie sind im Entwurf bearbeitet, aber nicht erneut geprüft.
- Es gibt kein Testprojekt. Bis Ticket 08 gilt die Anbindung als nicht am echten Dienst geprüft.
- Gemergt wird erst, wenn das Schreiben an einem echten Testprojekt geprüft ist (Ticket 08).
- ADR 0052 (PRs über eine Plattform) ist vorgeschlagen, nicht angenommen.
- Nicht in diesem Inkrement: Work Items ändern, Pipelines starten, Azure DevOps Server.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

<!-- minimap-pr: pr-feature-azure-devops-b6cf556 -->

## Kommentare
