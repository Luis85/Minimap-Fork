---
schema_version: 3
id: "pr-claude-pr-outcome-und-bilder-44b31d1"
title: "PR-Beschreibungen: Outcome und Bild zuerst"
stage: "in-development"
claim:
  status: "claimed"
  since: "2026-12-24T13:10:43.887Z"
collaborators: []
blocked_by: []
arbeitsstand: null
branch: "claude/pr-outcome-und-bilder-ba6f13"
base: "main"
worktree: ".claude/worktrees/pr-outcome-und-bilder-ba6f13"
created_at: "2026-12-24T13:10:43.887Z"
updated_at: "2026-12-24T17:45:49.481Z"
github:
  number: 371
  url: "https://github.com/MichaelKayos/Minimap/pull/371"
  node_id: "PR_kwDOWAAyNc8AAAABZ5FUJA"
  state: "open"
  draft: true
  author: "Luis85"
  assignees:
    - "Luis85"
  labels:
    - "claimed"
    - "stage:in-development"
  milestone: null
  head_sha: "c9278bcb20c0f2102631631793f93c806a277bbe"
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
    skipped: 12
    failing_names: []
  additions: 505
  deletions: 43
  changed_files: 27
  commits: 2
  comments: 0
  closing_issues: []
  created_at: "2026-12-24T17:45:45Z"
  updated_at: "2026-12-24T17:45:48Z"
  closed_at: null
  merged_at: null
  merged_by: null
  synced_at: "2026-12-24T17:45:49.481Z"
---

# PR-Beschreibungen: Outcome und Bild zuerst

`pr-claude-pr-outcome-und-bilder-44b31d1` · [#371](https://github.com/MichaelKayos/Minimap/pull/371) · Stufe: in-development

## Worum es geht

**Was:** Jede PR-Beschreibung beginnt künftig mit drei kurzen Sätzen in Alltagssprache und einem Bild. Technische Details stehen darunter, teils eingeklappt.

**Nutzen:** Wer einen PR öffnet, versteht ohne Scrollen und ohne Tickets, was gebaut wird und wozu. Die Skills schreiben diese Form selbst und halten sie aktuell.

**Outcome:** Über PRs lässt sich schneller entscheiden, weil niemand mehr nachfragen oder die Tickets lesen muss, um den Zweck zu verstehen (Annahme). Erkennbar daran, dass die nächsten PRs ohne Nacharbeit so aussehen wie rechts im Bild.

![Dieselbe Beschreibung (PR 338) vorher als Liste technischer Punkte und nachher mit Was, Nutzen, Outcome und Bild](https://raw.githubusercontent.com/MichaelKayos/Minimap/0ed357ff8da65c3b50ef7ec662ed429f5b51f5b3/vorher-nachher.png)

**Vorhaben:** neben der Roadmap

## Tickets

- `.scratch/native-pull-requests/issues/25-beschreibung-mit-outcome-und-bild.md` · in Arbeit

## Von Hand prüfen

- Liest sich dieser PR so, wie du es dir wünschst?

## Offen

- Beschreibungen bestehender PRs bleiben, wie sie sind; `update-pr` stellt sie einzeln um.
- Minimap selbst zeigt Beschreibungen als reinen Text, dort erscheinen Bild und eingeklappte Teile noch als Quelltext.

## Änderungen

<details>
<summary>Für Reviewer</summary>

- `PULL_REQUEST_TEMPLATE.md`: neue Reihenfolge; die Überschriften bleiben, damit App und Skripte sie weiter finden
- Skills `start-pr`, `update-pr`, `prepare-pr-review`, `ready-for-feedback-pr`, `idea`, `ui-clickdummy`, `architecture-maps` schreiben die neue Form
- `npm run pr:bild` (`scripts/lib/pr-image.mjs`): legt Bilder unter `refs/pr-bilder/<id>` ab, außerhalb von Branches und Klonen; die Adresse nennt den Commit und überlebt das Löschen des Branches
- `docs/howto/bild-im-pull-request.md`: vom Clickdummy zum Bild im PR
- `npm run ueberblick` liest den Satz hinter „Was“ (`scripts/ueberblick/lesen.ts`)
- `emptyDescription` in `scripts/lib/pr-record.mjs`: leere Vorlage für neue Datensätze

</details>

## Prüfung

<details>
<summary>Checks auf dem letzten Commit</summary>

- [ ] `npm run check:fast`
- [ ] `npm run quality:change`
- [ ] `Entwurf grün` auf dem letzten Commit
- [ ] `CI grün` auf dem letzten Commit (erst nach dem Entwurf)
- [ ] Regeln aus `DEFINITION_OF_DONE.md` erfüllt oder unter „Offen“ begründet

</details>


<!-- minimap-pr: pr-claude-pr-outcome-und-bilder-44b31d1 -->

🤖 Generated with [Claude Code](https://claude.com/claude-code)

## Kommentare
