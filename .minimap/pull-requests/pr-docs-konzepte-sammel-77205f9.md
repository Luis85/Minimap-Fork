---
schema_version: 3
id: "pr-docs-konzepte-sammel-77205f9"
title: "Konzepte aus zehn Pull Requests in Ideation und Design sammeln"
stage: "in-review"
claim:
  status: "claimed"
  since: "2026-12-29T09:22:26.576Z"
collaborators: []
blocked_by: []
arbeitsstand: null
branch: "docs/konzepte-sammel"
base: "main"
worktree: ".claude/worktrees/feature-integration-manager"
created_at: "2026-12-29T09:22:26.576Z"
updated_at: "2026-12-29T09:32:22.961Z"
github:
  number: 412
  url: "https://github.com/MichaelKayos/Minimap/pull/412"
  node_id: "PR_kwDOWAAyNc8AAAABbJw7pQ"
  state: "open"
  draft: true
  author: "Luis85"
  assignees:
    - "Luis85"
  labels:
    - "claimed"
    - "stage:in-review"
  milestone: null
  head_sha: "0b5d903d008a781d993fca44135d67ce9f40f3f6"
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
    skipped: 15
    failing_names: []
  additions: 7203
  deletions: 29
  changed_files: 77
  commits: 31
  comments: 0
  closing_issues: []
  created_at: "2026-12-29T09:32:18Z"
  updated_at: "2026-12-29T09:32:22Z"
  closed_at: null
  merged_at: null
  merged_by: null
  synced_at: "2026-12-29T09:32:22.961Z"
---

# Konzepte aus zehn Pull Requests in Ideation und Design sammeln

`pr-docs-konzepte-sammel-77205f9` · [#412](https://github.com/MichaelKayos/Minimap/pull/412) · Stufe: in-review

## Worum es geht

**Was:** Die Konzepte, Tickets und Clickdummys aus zehn Pull Requests in Ideation und Design kommen gesammelt nach `main`: #383, #385, #386, #387, #388, #389, #390, #392, #394 und #395. Kein Code der App ändert sich.

**Nutzen:** Wer weiterplant, findet die Entwürfe in `main` und muss sie nicht aus zehn Branches zusammensuchen.

**Outcome:** Annahme – neue Pull Requests zu diesen Themen beginnen auf `main` und lesen Konzept und Entscheidungen direkt dort.

**Vorhaben:** neben der Roadmap

## Tickets

Keine eigenen. Neu im Backlog sind `mehrere-konten/25` bis `30` (#392) und `studio-methoden/01` und `02` (#394).

## Von Hand prüfen

- Feature Backlog öffnen: Die Epics „Minimap Studio“ und „Minimap Agenten“ stehen da.

## Offen

- **Drei Clickdummys fehlen noch:** `pr-stack` (#385), `user-feedback` (#390) und `zielbild` (#386) brauchen Dateien, die erst mit #372 nach `main` kommen. Sie bleiben samt ihrer Akte in diesen drei Pull Requests. Bis dahin führen Verweise der Konzepte auf diese Clickdummys und auf einzelne Quelldateien aus #372 ins Leere.
- #387 enthält keine eigene Änderung; sein Konzept `specs/backlog.md` lag schon in #385.
- Beim Nachziehen von `main` in #372 entsteht ein Konflikt in `.scratch/remote-control/spec.md`: beide Seiten behalten.

## Änderungen

<details>
<summary>Für Reviewer</summary>

- #392, #394 und #395 sind normal gemergt.
- #383, #385, #386, #388, #389 und #390 bauen auf #372 auf. Übernommen sind nur ihre eigenen Änderungen, je ein Commit mit dem Quellcommit in der Nachricht. Kein Commit aus #372 ist enthalten.
- Einzige Abweichung von der Quelle: In `.scratch/remote-control/spec.md` fehlt der Verweis auf `specs/cli-server.md`, weil die Datei aus #372 stammt.

</details>

## Prüfung

<details>
<summary>Checks auf dem letzten Commit</summary>

- [x] Unit-Tests zu Skripten, Regeln und Workflows
- [ ] `npm run check:fast`: am Stück nicht gelaufen, der Rechner hat dafür zu wenig Speicher; die CI prüft es
- [ ] `node tests/e2e/run.mjs --affected`: nicht gelaufen, an der App ändert sich nichts
- [ ] `CI grün` auf dem letzten Commit
- [ ] Regeln aus `DEFINITION_OF_DONE.md` erfüllt oder unter „Offen“ begründet

</details>

🤖 Generated with [Claude Code](https://claude.com/claude-code)

<!-- minimap-pr: pr-docs-konzepte-sammel-77205f9 -->

## Kommentare
