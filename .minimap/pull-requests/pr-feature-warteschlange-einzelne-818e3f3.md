---
schema_version: 3
id: "pr-feature-warteschlange-einzelne-818e3f3"
title: "Einzelne Prüfungen warten aufeinander"
stage: "in-development"
claim:
  status: "claimed"
  since: "2026-12-30T22:11:32.998Z"
collaborators: []
blocked_by: []
arbeitsstand: null
branch: "feature/warteschlange-einzelne-pruefungen"
base: "main"
worktree: ".claude/worktrees/feature-warteschlange-einzelne-pruefungen"
created_at: "2026-12-30T22:11:32.998Z"
updated_at: "2026-12-30T22:18:58.148Z"
github:
  number: 444
  url: "https://github.com/MichaelKayos/Minimap/pull/444"
  node_id: "PR_kwDOWAAyNc8AAAABbrGvYg"
  state: "open"
  draft: true
  author: "Luis85"
  assignees:
    - "Luis85"
  labels:
    - "claimed"
    - "stage:in-development"
  milestone: null
  head_sha: "a1a3cded482c3a69e0eef0bf80d2e9bd26db7da1"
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
  additions: 457
  deletions: 10
  changed_files: 10
  commits: 3
  comments: 0
  closing_issues: []
  created_at: "2026-12-30T22:18:55Z"
  updated_at: "2026-12-30T22:18:57Z"
  closed_at: null
  merged_at: null
  merged_by: null
  synced_at: "2026-12-30T22:18:58.148Z"
---

# Einzelne Prüfungen warten aufeinander

`pr-feature-warteschlange-einzelne-818e3f3` · [#444](https://github.com/MichaelKayos/Minimap/pull/444) · Stufe: in-development

## Worum es geht

**Was:** Typprüfung, ESLint, oxlint und einzelne Vitest-Läufe warten von selbst aufeinander, auch wenn mehrere Chats sie in verschiedenen Worktrees starten. Auf einem kleinen Linux-Rechner läuft immer nur eine große Prüfung zur Zeit.

**Nutzen:** Mehrere Chats können nebeneinander arbeiten, ohne dass dem Rechner der Speicher ausgeht und Minimap oder andere Programme stocken. Niemand muss mehr an eine Sperre denken.

**Outcome:** Auf dem Rechner mit 8 GB laufen keine zwei großen Prüfungen mehr zugleich. Am 30.12. waren es drei, mit 1,1 GB freiem Speicher. Ob es wirkt, zeigt sich daran, dass keine Hintergrundbefehle mehr wegen Speichermangel enden.

**Vorhaben:** neben der Roadmap

## Tickets

- `.scratch/infrastructure/issues/46-typpruefung-und-eslint-in-die-warteschlange.md` · gebaut

## Von Hand prüfen

- In zwei Worktrees zugleich `npm run typecheck` starten: Der zweite nennt sofort, worauf er wartet, und startet danach von selbst.

## Offen

- Auch ein Test über eine einzelne Datei wartet auf einem kleinen Rechner auf einen laufenden Bau oder E2E-Lauf. Ohne Warten: `MINIMAP_WARTESCHLANGE=aus`.
- Ein direktes `npx eslint` wartet nicht. Der Weg dafür ist `npm run lint:eslint -- <Dateien>`.

## Änderungen

<details>
<summary>Für Reviewer</summary>

- `scripts/lib/machine-lock.mjs`: nimmt die Sperre, die Sessions schon von Hand nehmen, über einen Helfer mit `flock`. Endet der Befehl, auch hart, ist sie frei. Ob ein Vorfahr sie schon hält, steht in `/proc`.
- `machine-queue.mjs`: auf einem kleinen Linux-Rechner erst die Sperre, dann die Marke. Diese Reihenfolge verhindert, dass zwei Befehle aufeinander warten.
- `vitest.config.ts`: Ein Lauf mit `run` stellt sich an, die Beobachtung nicht.
- `npm run lint` über alles läuft dadurch auf kleinen Linux-Rechnern unter der vorhandenen Speichergrenze.

</details>

## Prüfung

<details>
<summary>Checks auf dem letzten Commit</summary>

- [x] Tests mit echten Prozessen für Warten, Abbruch und verschachtelten Aufruf
- [x] Probe mit den echten Befehlen
- [ ] `CI grün` auf dem letzten Commit

</details>

🤖 Generated with [Claude Code](https://claude.com/claude-code)

<!-- minimap-pr: pr-feature-warteschlange-einzelne-818e3f3 -->

## Kommentare
