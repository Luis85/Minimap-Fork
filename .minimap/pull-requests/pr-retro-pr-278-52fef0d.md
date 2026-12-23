---
schema_version: 3
id: "pr-retro-pr-278-52fef0d"
title: "Retro zu PR #278: Verbesserungen an Werkzeug, Prozess und Sandbox-Projekt"
stage: "refinement"
claim:
  status: "claimed"
  since: "2026-12-23T07:13:35.035Z"
collaborators: []
blocked_by: []
arbeitsstand: null
branch: "retro/pr-278"
base: "main"
worktree: ".claude/worktrees/retro-pr-278"
created_at: "2026-12-23T07:13:35.035Z"
updated_at: "2026-12-23T07:14:28.310Z"
github:
  number: 332
  url: "https://github.com/MichaelKayos/Minimap/pull/332"
  node_id: "PR_kwDOWAAyNc8AAAABZWY5mw"
  state: "open"
  draft: true
  author: "Luis85"
  assignees:
    - "Luis85"
  labels:
    - "claimed"
    - "stage:refinement"
  milestone: null
  head_sha: "68c3200846836117b32dc9d3ab6c5d0168c02447"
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
    skipped: 22
    failing_names: []
  additions: 337
  deletions: 0
  changed_files: 13
  commits: 2
  comments: 0
  closing_issues: []
  created_at: "2026-12-23T07:14:21Z"
  updated_at: "2026-12-23T07:14:23Z"
  closed_at: null
  merged_at: null
  merged_by: null
  synced_at: "2026-12-23T07:14:28.310Z"
---

# Retro zu PR #278: Verbesserungen an Werkzeug, Prozess und Sandbox-Projekt

`pr-retro-pr-278-52fef0d` · [#332](https://github.com/MichaelKayos/Minimap/pull/332) · Stufe: refinement

## Worum es geht

Die Retro zu [PR #278](https://github.com/MichaelKayos/Minimap/pull/278) (Sandbox-Projekt) und elf Tickets für später, zu Werkzeug, Prozess und App. Dieser PR ändert keinen Code. Zuerst lohnen sich sandbox-projekt/10 (nach einem Absturz beim Löschen kann zuletzt Gespeichertes verloren gehen) und infrastructure/31 bis 34 (fünf von sieben roten CI-Läufen wären lokal aufgefallen).

## Tickets

- `.scratch/infrastructure/issues/31-pruefung-vor-dem-push.md`: offen (`needs-triage`), Eine Prüfung vor dem Push
- `.scratch/infrastructure/issues/32-welle-erst-nach-gruen-pushen.md`: offen (`needs-triage`), Eine Welle erst nach grüner Prüfung pushen
- `.scratch/infrastructure/issues/33-main-je-welle-holen.md`: offen (`needs-triage`), `main` je Welle holen
- `.scratch/infrastructure/issues/34-adr-nummern-eindeutig.md`: offen (`needs-triage`), ADR-Nummern eindeutig halten
- `.scratch/infrastructure/issues/35-grosse-tickets-schneiden.md`: offen (`needs-triage`), Große Tickets vor dem Bau schneiden
- `.scratch/sandbox-projekt/issues/10-absturz-beim-loeschen.md`: offen (`needs-triage`), Nach einem Absturz beim Löschen noch einmal zählen
- `.scratch/sandbox-projekt/issues/11-grund-an-der-karte.md`: offen (`needs-triage`), Grund an der Karte „Nicht gelöscht“
- `.scratch/sandbox-projekt/issues/12-schneller-nachsehen.md`: offen (`needs-triage`), Schneller bis zur Rückfrage beim Löschen
- `.scratch/sandbox-projekt/issues/13-handproben.md`: offen (`needs-triage`), Handproben für Sandbox-Projekte
- `.scratch/sandbox-projekt/issues/14-politur.md`: offen (`needs-triage`), Politur: Karte, Löschdialog und Rückfrage beim Beenden
- `.scratch/testarchitektur/issues/96-app-start-einmal-wiederholen.md`: offen (`needs-triage`), E2E: App-Start nach Zeitüberschreitung einmal wiederholen

## Änderungen

- `docs/retros/pr-claude-sandbox-projekt-9ca4c4-ef5e7c0.md`: Signale, Reibung mit Ursache, Verbesserungen nach Wirkung und Aufwand

## Prüfung

Nur Markdown, darum lokal keine Tests.

- [ ] `CI grün` auf dem letzten Commit
- [ ] Regeln aus `DEFINITION_OF_DONE.md` erfüllt oder unten begründet

## Von Hand prüfen

- Tickets sichten: Priorität, Schnitt und Kriterien

## Offen

- Die Tickets unter `sandbox-projekt` setzen den Merge von [PR #278](https://github.com/MichaelKayos/Minimap/pull/278) voraus. Bis dahin fehlt dem Bereich auf diesem Zweig seine `spec.md`.
- Die Befragung aus `pr-retro` steht aus; die Gewichtung ist die Sicht der Sitzung.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

<!-- minimap-pr: pr-retro-pr-278-52fef0d -->

## Kommentare
