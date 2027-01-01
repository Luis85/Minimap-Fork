---
schema_version: 3
id: "pr-feature-minimap-agenten-0284778"
title: "Minimap Agenten: Epic an einem Platz entwerfen, spezifizieren und schneiden"
stage: "design"
claim:
  status: "claimed"
  since: "2026-12-27T11:48:07.073Z"
collaborators: []
blocked_by: []
arbeitsstand: null
branch: "feature/minimap-agenten"
base: "main"
worktree: ".claude/worktrees/feature-minimap-agenten"
created_at: "2026-12-27T11:48:07.073Z"
updated_at: "2026-12-27T11:49:39.088Z"
github:
  number: 395
  url: "https://github.com/MichaelKayos/Minimap/pull/395"
  node_id: "PR_kwDOWAAyNc8AAAABalTzCQ"
  state: "open"
  draft: true
  author: "Luis85"
  assignees:
    - "Luis85"
  labels:
    - "claimed"
    - "stage:design"
  milestone: null
  head_sha: "075c64e9914921fe8ab6a531e5cbb514aa7bbcc6"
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
    passing: 0
    failing: 0
    pending: 0
    skipped: 0
    failing_names: []
  additions: 211
  deletions: 0
  changed_files: 4
  commits: 1
  comments: 0
  closing_issues: []
  created_at: "2026-12-27T11:49:36Z"
  updated_at: "2026-12-27T11:49:38Z"
  closed_at: null
  merged_at: null
  merged_by: null
  synced_at: "2026-12-27T11:49:39.088Z"
---

# Minimap Agenten: Epic an einem Platz entwerfen, spezifizieren und schneiden

`pr-feature-minimap-agenten-0284778` · [#395](https://github.com/MichaelKayos/Minimap/pull/395) · Stufe: design

## Worum es geht

**Was:** Die Agenten-Themen bekommen ein eigenes Epic. Bestand, Entwürfe und Aufgaben aus dem Studio und aus offenen Pull Requests stehen hier in einem Plan und werden für kleinere Child-PRs vorbereitet.

**Nutzen:** Heute liegen die Agenten-Themen zwischen Research und Personas und in mehreren offenen Pull Requests. Danach ist der ganze Umfang sichtbar und klar, was schon entschieden ist und was als Nächstes gebaut wird.

**Outcome:** Annahme: Eine Person legt einen eigenen Agenten im Projekt an, gibt ihm einen Auftrag und sieht jederzeit, was er tut und warum. Für diesen PR gilt: Jeder Child-PR lässt sich ohne Rückfrage zum Zuschnitt beginnen.

**Vorhaben:** neben der Roadmap

## Tickets

35 Tickets, davon 24 auf `main` und 11 nur in #369 und #372. Zwei sind dort schon erledigt (74, 80), nach dem Merge sind es vier. Kein Ticket ist verschoben oder geändert. Aufstellung und Schnittvorschlag stehen in `.scratch/minimap-agenten/specs/epic-plan.md`.

## Von Hand prüfen

- Feature Backlog öffnen: Das Epic „Minimap Agenten“ steht hinter „Autopilot“ und zeigt ein Feature.

## Offen

- Der Schnitt in elf Teile ist ein Vorschlag.
- Die Tickets ziehen erst um, wenn #369 und #372 gemergt sind. Bis dahin zeigt das Board sie weiter im bisherigen Bereich.
- Zu entscheiden: Übernahme von #279, Zugehörigkeit von Agent Inbox, Agent Harness und Werkzeugen von Agenten, Rückgabe von sechs Tickets ans Studio.

## Änderungen

<details>
<summary>Für Reviewer</summary>

- Neues Epic `minimap-agenten` in `.minimap/workflow.json`, direkt hinter `autopilot`.
- Neuer Bereich `.scratch/minimap-agenten/` mit `spec.md` und Epic-Plan.
- Nur Dokumentation, kein Produktcode.

</details>

## Prüfung

<details>
<summary>Checks auf dem letzten Commit</summary>

- [ ] `npm run check:fast`
- [ ] `node tests/e2e/run.mjs --affected`
- [ ] `npm run quality:change`
- [ ] `CI grün` auf dem letzten Commit
- [ ] Regeln aus `DEFINITION_OF_DONE.md` erfüllt oder unter „Offen“ begründet

</details>

🤖 Generated with [Claude Code](https://claude.com/claude-code)

<!-- minimap-pr: pr-feature-minimap-agenten-0284778 -->

## Kommentare
