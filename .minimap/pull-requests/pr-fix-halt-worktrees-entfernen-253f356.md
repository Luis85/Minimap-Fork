---
schema_version: 3
id: "pr-fix-halt-worktrees-entfernen-253f356"
title: "Kein langer Halt beim Entfernen mehrerer Worktrees"
stage: "in-development"
claim:
  status: "claimed"
  since: "2026-12-30T21:22:06.516Z"
collaborators: []
blocked_by: []
arbeitsstand: null
branch: "fix/halt-worktrees-entfernen"
base: "main"
worktree: ".claude/worktrees/fix-halt-worktrees-entfernen"
created_at: "2026-12-30T21:22:06.516Z"
updated_at: "2026-12-30T21:24:03.447Z"
github:
  number: 441
  url: "https://github.com/MichaelKayos/Minimap/pull/441"
  node_id: "PR_kwDOWAAyNc8AAAABbqV7fQ"
  state: "open"
  draft: true
  author: "Luis85"
  assignees:
    - "Luis85"
  labels:
    - "claimed"
    - "stage:in-development"
  milestone: null
  head_sha: "3b19aa809026fe65b310e51e45568e034cce05db"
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
  additions: 240
  deletions: 27
  changed_files: 8
  commits: 1
  comments: 0
  closing_issues: []
  created_at: "2026-12-30T21:24:00Z"
  updated_at: "2026-12-30T21:24:03Z"
  closed_at: null
  merged_at: null
  merged_by: null
  synced_at: "2026-12-30T21:24:03.447Z"
---

# Kein langer Halt beim Entfernen mehrerer Worktrees

`pr-fix-halt-worktrees-entfernen-253f356` · [#441](https://github.com/MichaelKayos/Minimap/pull/441) · Stufe: in-development

## Worum es geht

**Was:** Werden mehrere Worktrees auf einmal entfernt, rechnet Minimap dabei nur noch kurz. Bisher hing die Beobachtung aller Worktrees an einer einzigen Stelle, jetzt hat jeder seine eigene.

**Nutzen:** Wer aufräumt, kann am Rechner und am Handy weiterarbeiten. Bisher antwortete der Server danach bis zu 11 Sekunden lang nicht.

**Outcome:** Kein Stillstand ab einer Sekunde beim Entfernen von fünf Worktrees. An einer eigenen Instanz mit 20 Worktrees stand der alte Stand 1,7 und danach 2,5 Sekunden still, der neue nie eine Sekunde. Ob das am echten Server ebenso gilt, zeigt sein Protokoll nach dem Einspielen.

**Vorhaben:** neben der Roadmap

## Tickets

- `.scratch/performance/issues/17-halt-nach-dem-entfernen-mehrerer-worktrees.md` · gebaut und gemessen

## Von Hand prüfen

- Mehrere Worktrees auf einmal entfernen, während ein Handy verbunden ist: Die Ansicht reagiert weiter, und das Board zeigt danach die übrigen.

## Offen

- Ziel sind 0,1 Sekunden. In einer Probe nur mit der Beobachtung bleiben 0,5 Sekunden (vorher 3,2) bei fünf Worktrees, weil jede gelöschte Datei einzeln gemeldet wird.

## Änderungen

<details>
<summary>Für Reviewer</summary>

- `watch-hub.ts`: Liegen angemeldete Wurzeln ineinander, gilt für einen Verbraucher die nächste statt der obersten. Ein Wächter darüber übernimmt ihn nicht.
- `watchApart` in `ports/file-watcher.ts`: meldet einen Worktree an, beobachtet darin und gibt beides zusammen frei. Board und Studio nutzen es.
- Ist ein Worktree zugleich als eigene Umgebung offen, hat er jetzt einen eigenen Wächter neben dem des Hauptordners.

</details>

## Prüfung

<details>
<summary>Checks auf dem letzten Commit</summary>

- [x] Unit-Tests zu Umgebung, Board-Wächter und Studio
- [x] `npm run quality:change`
- [ ] `CI grün` auf dem letzten Commit

</details>

🤖 Generated with [Claude Code](https://claude.com/claude-code)

<!-- minimap-pr: pr-fix-halt-worktrees-entfernen-253f356 -->

## Kommentare
