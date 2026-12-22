---
schema_version: 3
id: "pr-feature-idea-skill-2c05f70"
title: "/idea startet Ideation und Grilling mit laufend aktualisiertem PR"
stage: "in-review"
claim:
  status: "claimed"
  since: "2026-12-22T16:49:48.779Z"
collaborators: []
blocked_by: []
arbeitsstand: null
branch: "feature/idea-skill"
base: "main"
worktree: ".claude/worktrees/feature-idea-skill"
created_at: "2026-12-22T16:49:48.779Z"
updated_at: "2026-12-22T16:51:02.448Z"
github:
  number: 325
  url: "https://github.com/MichaelKayos/Minimap/pull/325"
  node_id: "PR_kwDOWAAyNc8AAAABZIW-vA"
  state: "open"
  draft: false
  author: "Luis85"
  assignees:
    - "Luis85"
  labels:
    - "claimed"
    - "stage:in-review"
  milestone: null
  head_sha: "3ad0e99d1e1c8240435c6216224acbfad8a419ca"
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
    skipped: 16
    failing_names: []
  additions: 145
  deletions: 0
  changed_files: 3
  commits: 1
  comments: 0
  closing_issues: []
  created_at: "2026-12-22T16:50:57Z"
  updated_at: "2026-12-22T16:50:59Z"
  closed_at: null
  merged_at: null
  merged_by: null
  synced_at: "2026-12-22T16:51:02.448Z"
---

# /idea startet Ideation und Grilling mit laufend aktualisiertem PR

`pr-feature-idea-skill-2c05f70` · [#325](https://github.com/MichaelKayos/Minimap/pull/325) · Stufe: in-review

## Worum es geht

Mit `/idea` beginnt eine Ideensession direkt in Claude oder über das Minimap-Menü. Der Skill legt früh einen lokalen PR an und fragt vor der Veröffentlichung als GitHub-Draft. Während Ideation und Grilling hält er Ergebnisse, Entscheidungen und offene Fragen nach jeder Antwort fest.

## Tickets

Kein separates Ticket.

## Änderungen

- `.claude/skills/idea/SKILL.md` führt durch beide Interviews, PR-Pflege und Übergabe.
- `.minimap/templates/idea.md` startet den Skill mit optionalen Dateiverweisen.

## Prüfung

- Skill-Validierung und Formatierung erfolgreich.
- Vorlagenparser mit und ohne Dateiverweise geprüft.
- Lokaler PR-Datensatz behält Gesprächsergebnisse beim Wechsel zu `design`.

## Von Hand prüfen

`/idea` mit einer Idee starten, lokal bleiben und eine Frage beantworten. Im PR sollte die Antwort die offene Frage ablösen.

## Offen

Das vollständige Interview mit laufender GitHub-Synchronisierung wurde nicht live getestet.

<!-- minimap-pr: pr-feature-idea-skill-2c05f70 -->

## Kommentare
