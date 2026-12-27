---
schema_version: 3
id: "pr-docs-backlog-pflege-87d1c17"
title: "Backlog aufräumen: elf Pläne aus offenen Pull Requests an einem Platz"
stage: "refinement"
claim:
  status: "claimed"
  since: "2026-12-27T20:56:56.160Z"
collaborators: []
blocked_by: []
arbeitsstand: null
branch: "docs/backlog-pflege"
base: "main"
worktree: ".claude/worktrees/docs-backlog-pflege"
created_at: "2026-12-27T20:56:56.160Z"
updated_at: "2026-12-27T20:59:15.722Z"
github:
  number: 399
  url: "https://github.com/MichaelKayos/Minimap/pull/399"
  node_id: "PR_kwDOWAAyNc8AAAABarmsIw"
  state: "open"
  draft: true
  author: "Luis85"
  assignees:
    - "Luis85"
  labels:
    - "claimed"
    - "stage:refinement"
  milestone: null
  head_sha: "bb5e17b844fb44014aac748f548ab53fab8c24b4"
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
  additions: 14920
  deletions: 14
  changed_files: 169
  commits: 12
  comments: 0
  closing_issues: []
  created_at: "2026-12-27T20:59:12Z"
  updated_at: "2026-12-27T20:59:14Z"
  closed_at: null
  merged_at: null
  merged_by: null
  synced_at: "2026-12-27T20:59:15.722Z"
---

# Backlog aufräumen: elf Pläne aus offenen Pull Requests an einem Platz

`pr-docs-backlog-pflege-87d1c17` · [#399](https://github.com/MichaelKayos/Minimap/pull/399) · Stufe: refinement

## Worum es geht

**Was:** Die Pläne aus elf offenen Pull Requests ohne Code kommen gesammelt ins Backlog. Danach können die elf geschlossen werden; gebaut wird hier nichts.

**Nutzen:** Die Liste der offenen Pull Requests zeigt wieder, woran gearbeitet wird. Die Ideen stehen dort, wo sie priorisiert werden: im Backlog.

**Outcome:** Annahme: Von 29 offenen Pull Requests bleiben acht, sobald auch die Pläne zu Remote Control, die OpenTelemetry-Research, Dashboard und Handbuch entschieden sind. Kein Plan geht verloren.

**Vorhaben:** neben der Roadmap

## Tickets

86 Tickets, je Pull Request ein Commit. Sie behalten ihren Stand; keines wird durch diesen Pull Request zum Bau freigegeben.

| Aus | Plan | Bereich |
| --- | --- | --- |
| #61 | Todos | `todos` |
| #72 | Minimap Multiplayer (neues Epic) | `teamraeume`, `teamboard`, `teamuebergaben` |
| #162 | Kontakte | `kontakte` |
| #279 | Agenten nach außen | `agents-actors-and-personas` |
| #285 | Routinen | `routinen` |
| #297 | Workflow-Skill meldet sich über die Agenten-API | `workflows`, `agent-driven-interactions` |
| #298 | Neun Research-Tickets | mehrere |
| #329 | Entwicklungsmetriken im Produkt | `entwicklungsmetriken` |
| #343 | Antworten ohne wartenden Agenten (bisher nur Beschreibung) | `agent-driven-interactions/87` |
| #379 | Whiteboards: Bibliothek und Editor | `whiteboards` und Nachbarn |
| #380 | Releases: Nachschliff | `releases` |

## Von Hand prüfen

- Im Feature Backlog das neue Epic „Minimap Multiplayer“ und die Bereiche „Todos“, „Kontakte“ und „Routinen“ öffnen.

## Offen

- Die elf Pull Requests bleiben offen, bis der Nutzer dem Ergebnis zustimmt; ihre Branches bleiben auch danach.
- Einige Pläne sind bis zu zwei Wochen alt und nicht gegen den heutigen Code geprüft. Vor dem Bau neu bewerten.
- „Todos“ gehört zu keinem Epic.
- #279 berührt sich mit dem Epic „Minimap Agenten“ (#395); dort einordnen.

## Änderungen

<details>
<summary>Für Reviewer</summary>

- Neue Nummern, weil die alten in `main` oder in offenen Pull Requests vergeben sind: `agents-actors-and-personas` 69 bis 73 sind 85 bis 89, ADR 0041 ist 0064, `agent-driven-interactions/82` ist 86, `releases/14` und `15` sind 28 und 29, `testarchitektur/108` ist 112. Jedes Ticket nennt seine alte Nummer.
- Die Akten der elf Pull Requests sind nicht übernommen.
- `GLOSSARY.md`: Kontakt, Ich-Kontakt, Routine.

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

<!-- minimap-pr: pr-docs-backlog-pflege-87d1c17 -->

## Kommentare
