---
schema_version: 3
id: "pr-feature-inbox-haengende-38eb653"
title: "Inbox: gescheiterte, abgelaufene und belegte Aufträge auflösen"
stage: "in-development"
claim:
  status: "claimed"
  since: "2026-12-22T17:35:24.660Z"
collaborators: []
blocked_by: []
arbeitsstand: null
branch: "feature/inbox-haengende-auftraege"
base: "main"
worktree: ".claude/worktrees/feature-inbox-haengende-auftraege"
created_at: "2026-12-22T17:35:24.660Z"
updated_at: "2026-12-22T17:36:01.989Z"
github:
  number: 327
  url: "https://github.com/MichaelKayos/Minimap/pull/327"
  node_id: "PR_kwDOWAAyNc8AAAABZJQTLw"
  state: "open"
  draft: true
  author: "Luis85"
  assignees:
    - "Luis85"
  labels:
    - "claimed"
    - "stage:in-development"
  milestone: null
  head_sha: "fa8bb3379c26f495a64f7d7a1610994ace69edb6"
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
    skipped: 14
    failing_names: []
  additions: 796
  deletions: 210
  changed_files: 37
  commits: 3
  comments: 0
  closing_issues: []
  created_at: "2026-12-22T17:35:50Z"
  updated_at: "2026-12-22T17:35:52Z"
  closed_at: null
  merged_at: null
  merged_by: null
  synced_at: "2026-12-22T17:36:01.989Z"
---

# Inbox: gescheiterte, abgelaufene und belegte Aufträge auflösen

`pr-feature-inbox-haengende-38eb653` · [#327](https://github.com/MichaelKayos/Minimap/pull/327) · Stufe: in-development

## Worum es geht

Koordinierte Inbox-Aufträge konnten hängen bleiben: Gescheiterte standen ohne Aktion dauerhaft in „Braucht dich“, der Anspruch externer Agenten lief nach 60 Sekunden mitten in der Arbeit ab, und ein unklarer Auftrag sperrte seinen Empfänger überall, ohne den Grund zu nennen. Jetzt lassen sie sich auflösen, verlängern und zuordnen.

## Tickets

- `.scratch/agent-inbox/issues/50-gescheiterte-auftraege-ohne-aktion.md` (gebaut)
- `.scratch/agent-inbox/issues/51-anspruch-laeuft-waehrend-der-arbeit-ab.md` (gebaut)
- `.scratch/agent-inbox/issues/52-belegter-empfaenger-ohne-grund.md` (gebaut)
- Neu angelegt, nicht Teil dieses PRs: 53 bis 57 (needs-triage)

## Änderungen

- Gescheiterte Aufträge: erneut beauftragen, erledigen oder neu zuweisen, erreichbar über „Klären“ an der Zustellung (`jobs.ts`, `claim-ledger.ts`, `InboxJobDialog.vue`, `InboxMessageDeliveries.vue`). Der alte Anspruch startet nie erneut.
- `acknowledge` kennt die Phase `working` und `lease_ms`; `started` und `working` verlängern den Anspruch, ohne Angabe auf 15 Minuten (`claims.ts`, `mcp-tools.ts`, Skill und Anleitung).
- Aufgehaltene Aufträge zeigen den Grund `recipient-busy` mit Sprung zum belegenden Auftrag (`dispatch.ts`, `dispatch-plan.ts`).

## Prüfung

In Arbeit, Ergebnisse folgen.

## Von Hand prüfen

- „Klären“ an einer gescheiterten Zustellung, Darstellung in schmaler Breite
- Ein externer Agent mit echter Arbeitszeit über einer Minute

## Offen

- Nach „Als gescheitert abschließen“ aktualisiert sich die Zustellung erst beim nächsten Abgleich, spätestens nach 30 Sekunden.
- Ältere App-Versionen können Journale mit den neuen Zuständen nicht lesen.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

<!-- minimap-pr: pr-feature-inbox-haengende-38eb653 -->

## Kommentare
