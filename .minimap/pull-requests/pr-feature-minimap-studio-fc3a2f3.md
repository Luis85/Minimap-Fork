---
schema_version: 3
id: "pr-feature-minimap-studio-fc3a2f3"
title: "Minimap Studio: Epic an einem Platz entwerfen, spezifizieren und schneiden"
stage: "design"
claim:
  status: "claimed"
  since: "2026-12-27T11:20:21.510Z"
collaborators: []
blocked_by: []
arbeitsstand: null
branch: "feature/minimap-studio"
base: "main"
worktree: ".claude/worktrees/feature-minimap-studio"
created_at: "2026-12-27T11:20:21.510Z"
updated_at: "2026-12-27T11:38:10.973Z"
github:
  number: 394
  url: "https://github.com/MichaelKayos/Minimap/pull/394"
  node_id: "PR_kwDOWAAyNc8AAAABalCS2g"
  state: "open"
  draft: true
  author: "Luis85"
  assignees:
    - "Luis85"
  labels:
    - "claimed"
    - "stage:design"
  milestone: null
  head_sha: "82b5302a949094588c7c1b7ffc4cb530c70c3300"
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
    passing: 7
    failing: 0
    pending: 1
    skipped: 17
    failing_names: []
  additions: 3259
  deletions: 6
  changed_files: 29
  commits: 11
  comments: 0
  closing_issues: []
  created_at: "2026-12-27T11:23:12Z"
  updated_at: "2026-12-27T11:38:10Z"
  closed_at: null
  merged_at: null
  merged_by: null
  synced_at: "2026-12-27T11:38:10.973Z"
---

# Minimap Studio: Epic an einem Platz entwerfen, spezifizieren und schneiden

`pr-feature-minimap-studio-fc3a2f3` · [#394](https://github.com/MichaelKayos/Minimap/pull/394) · Stufe: design

## Worum es geht

**Was:** Das Studio bekommt ein eigenes Epic. Entwurf, Spezifikation und Aufgaben aus sechs Bereichen und zwei offenen Entwürfen liegen hier an einem Platz und werden für kleinere Child-PRs vorbereitet.

**Nutzen:** Heute ist das Studio auf zwei Epics und mehrere PRs verteilt. Danach ist der ganze Umfang sichtbar und klar, was als Nächstes gebaut wird.

**Outcome:** Eine Idee aus dem Studio wird gebaut, und der Grund steht noch im Ergebnis. Für diesen PR gilt als Annahme: Jeder Child-PR lässt sich ohne Rückfrage zum Zuschnitt beginnen.

**Vorhaben:** Studio: von der Idee zum prüfbaren Auftrag

## Tickets

153 Tickets in sechs Bereichen: 66 in Prüfung, 10 erledigt, 77 noch nicht gebaut. 24 davon sind Agenten-Tickets und werden getrennt organisiert. Aufstellung und Schnittvorschlag stehen in `.scratch/design-studio/specs/minimap-studio.md`.

- `.scratch/studio-methoden/issues/01-grilling-studio-methoden.md` · aus #163 übernommen, wartet auf Triage
- `.scratch/studio-methoden/issues/02-clickdummy-deliverable-durchstich.md` · aus #163 übernommen, wartet auf Triage
- `.scratch/studio-ecs/issues/15-inventar.md` · Plan aus #331 übernommen, offen

## Von Hand prüfen

- Feature Backlog öffnen: Das Epic „Minimap Studio“ zeigt sechs Features.
- `npm run clickdummy -- studio-methoden/deliverables`: Der Durchstich aus #163 läuft.

## Offen

- Der Schnitt in elf Teile ist ein Vorschlag. Entschieden ist: zuerst die 66 gebauten Tickets abnehmen, die Agenten-Themen verlassen das Epic.
- Die Agenten-Tickets liegen bis zur Trennung noch im gemeinsamen Feature mit Research und Personas.
- Weitere Studio-Tickets liegen in #369 und #372 und sind hier nur verwiesen.

## Änderungen

<details>
<summary>Für Reviewer</summary>

- Neues Epic `minimap-studio` in `.minimap/workflow.json`; `epic:` in sechs `spec.md` umgestellt.
- `feature/studio-methoden` und `feature/studio-inventar-quellen` mit ihren Commits eingearbeitet.
- Nur Dokumentation, Tickets und Clickdummy, kein Produktcode.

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

<!-- minimap-pr: pr-feature-minimap-studio-fc3a2f3 -->

## Kommentare
