---
schema_version: 3
id: "pr-feature-azure-devops-b6cf556"
title: "Azure DevOps: Backlog, Pull Requests und CI lesen"
stage: "design"
assignees:
  - "Luis85"
collaborators: []
claim:
  status: "claimed"
  since: "2026-12-23T08:29:36.605Z"
blocked_by: []
arbeitsstand: null
branch: "feature/azure-devops"
base: "main"
worktree: ".claude/worktrees/feature-azure-devops"
created_at: "2026-12-23T08:29:36.605Z"
updated_at: "2026-12-23T08:29:36.605Z"
github: null
---

# Azure DevOps: Backlog, Pull Requests und CI lesen

`pr-feature-azure-devops-b6cf556` · noch nicht auf GitHub · Stufe: design

## Worum es geht

Minimap soll ein Azure-DevOps-Projekt über die az CLI anbinden, als eigene, abschaltbare Kern-Erweiterung. Das erste Inkrement liest nur: Work Items des Backlogs als Markdown in einem eigenen Ordner, dazu Pull Requests mit Policies und Pipeline-Läufen in der bestehenden PR-Ansicht. Stand: Entwurf, noch kein Produktcode.

## Tickets

- Noch keine. Sie entstehen nach dem Entwurf unter `.scratch/azure-devops/issues/`.

## Änderungen

- Bisher nur der Datensatz des Pull Requests.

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

## Kommentare
