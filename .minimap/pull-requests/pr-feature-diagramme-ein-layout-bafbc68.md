---
schema_version: 3
id: "pr-feature-diagramme-ein-layout-bafbc68"
title: "Diagramme: ein Layout überall, veraltete Belege erkennen"
stage: "in-development"
claim:
  status: "claimed"
  since: "2026-12-24T07:55:54.564Z"
collaborators: []
blocked_by: []
arbeitsstand: null
branch: "feature/diagramme-ein-layout-und-veraltete-belege"
base: "main"
worktree: ".claude/worktrees/feature-diagramme-ein-layout-und-veraltete-belege"
created_at: "2026-12-24T07:55:54.564Z"
updated_at: "2026-12-24T08:16:41.474Z"
github:
  number: 353
  url: "https://github.com/MichaelKayos/Minimap/pull/353"
  node_id: "PR_kwDOWAAyNc8AAAABZviBTQ"
  state: "open"
  draft: true
  author: "Luis85"
  assignees:
    - "Luis85"
  labels:
    - "claimed"
    - "stage:in-development"
  milestone: null
  head_sha: "7f182e3ded7e2c18c651b5378c691477c8206be6"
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
    passing: 9
    failing: 0
    pending: 1
    skipped: 14
    failing_names: []
  additions: 182
  deletions: 0
  changed_files: 8
  commits: 3
  comments: 0
  closing_issues: []
  created_at: "2026-12-24T07:56:06Z"
  updated_at: "2026-12-24T08:16:40Z"
  closed_at: null
  merged_at: null
  merged_by: null
  synced_at: "2026-12-24T08:16:41.474Z"
---

# Diagramme: ein Layout überall, veraltete Belege erkennen

`pr-feature-diagramme-ein-layout-bafbc68` · [#353](https://github.com/MichaelKayos/Minimap/pull/353) · Stufe: in-development

## Worum es geht

Minimap zeichnet C4-Sichten überall gleich: in der App, im Export und über die Kommandos. `check` sagt, wenn sich der Code hinter einem Beleg geändert hat, zeigt jede belegte Zeile und meldet Mängel im Bild. Der neue Skill `eli5` erklärt jemandem ohne Vorwissen eine Sache mit einem einfachen Bild und einem Vergleich; die häufigen Fragen zu Software und Produktentwicklung bringen die Diagramme fertig mit.

## Tickets

- `.scratch/agent-driven-interactions/issues/73-app-nutzt-neue-layouts.md`: Nachprüfen
- `.scratch/agent-driven-interactions/issues/75-veraltete-belege-erkennen.md`: Nachprüfen
- `.scratch/agent-driven-interactions/issues/76-check-meldet-bildmaengel.md`: Nachprüfen
- `.scratch/agent-driven-interactions/issues/77-belege-pruefbar.md`: Nachprüfen
- `.scratch/agent-driven-interactions/issues/78-fokus-blendet-ab.md`: Nachprüfen
- `.scratch/agent-driven-interactions/issues/79-fehler-und-anleitung.md`: Nachprüfen
- `.scratch/agent-driven-interactions/issues/81-skill-eli5.md`: Nachprüfen

## Prüfung

- [x] `Entwurf grün` auf `e80ae4271` (danach nur Tickets und Beschreibung)
- [x] E2E der betroffenen Abläufe unter Linux, in der CI
- [x] `npm run quality:change`: kein neuer Befund
- [ ] `CI grün`: läuft, sobald der Entwurf bereit ist

## Von Hand prüfen

- Den Baustein `architecture` in einer laufenden Session: Sicht wechseln, zoomen, Beleg öffnen
- `/eli5` mit einer eigenen Frage

## Offen

- Ticket 80 braucht eine Entscheidung zum Modell und ist nicht enthalten.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

<!-- minimap-pr: pr-feature-diagramme-ein-layout-bafbc68 -->

## Kommentare
