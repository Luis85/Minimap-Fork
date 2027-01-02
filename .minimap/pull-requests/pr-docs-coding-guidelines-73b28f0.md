---
schema_version: 3
id: "pr-docs-coding-guidelines-73b28f0"
title: "Coding-Guidelines: eine Seite für alle, die Code ändern"
stage: "in-review"
claim:
  status: "claimed"
  since: "2026-12-29T13:28:35.266Z"
collaborators: []
blocked_by: []
arbeitsstand: null
branch: "docs/coding-guidelines"
base: "main"
worktree: ".claude/worktrees/feature-integration-manager"
created_at: "2026-12-29T13:28:35.266Z"
updated_at: "2026-12-29T13:28:42.243Z"
github:
  number: 416
  url: "https://github.com/MichaelKayos/Minimap/pull/416"
  node_id: "PR_kwDOWAAyNc8AAAABbNazWw"
  state: "open"
  draft: true
  author: "Luis85"
  assignees:
    - "Luis85"
  labels:
    - "claimed"
    - "stage:in-review"
  milestone: null
  head_sha: "7973de5593e94e90c0bcdf0cf7fb902073671682"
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
  additions: 275
  deletions: 12
  changed_files: 15
  commits: 3
  comments: 0
  closing_issues: []
  created_at: "2026-12-29T13:28:39Z"
  updated_at: "2026-12-29T13:28:41Z"
  closed_at: null
  merged_at: null
  merged_by: null
  synced_at: "2026-12-29T13:28:42.243Z"
---

# Coding-Guidelines: eine Seite für alle, die Code ändern

`pr-docs-coding-guidelines-73b28f0` · [#416](https://github.com/MichaelKayos/Minimap/pull/416) · Stufe: in-review

## Worum es geht

**Was:** Eine neue Seite `docs/coding-guidelines.md` nennt zehn Grundsätze mit Grund und fünf harte Grenzen. Wer Code ändert, liest künftig diese Seite und nur den passenden Abschnitt der Architektur statt des ganzen Dokuments.

**Nutzen:** Agenten und Menschen steigen schneller ein und wissen, woran sie sich halten, ohne in ein starres Gerüst gezwängt zu werden.

**Outcome:** Annahme – Sessions beginnen mit weniger Lesestoff, und Prüfungen finden nicht mehr Verstöße als vorher. `pr-retro` und `final-check` zeigen es.

**Vorhaben:** Zielarchitektur

## Tickets

Keine. Auftrag des Nutzers vom 29.12.2026.

## Von Hand prüfen

- `docs/coding-guidelines.md` lesen: Passt der Wortlaut?

## Offen

- Ob die Seite wirkt, zeigt sich erst im Betrieb. Taucht dieselbe Art von Fund weiter auf, wird daraus eine Prüfung statt eines weiteren Satzes.

## Änderungen

<details>
<summary>Für Reviewer</summary>

- Übernommen ist genau `c31bf58d6bd5898963f84b3ebdb96ee1ebcf95f3` aus `Luis85/Minimap-Fork` (`arbeit/leitung-coding-guidelines`), aufgesetzt auf `main` `cb7917d1d4`. Dazu kommt nur diese Akte.
- Angepasst ist die Lesepflicht in `AGENTS.md`, `docs/howto/README.md`, sechs Skills und im Auftrag der Factory Worker (`scripts/werkbank/auftrag.ts`). `target-architecture`, `steer-architecture`, `foundation-review` und `architecture-maps` lesen weiter das ganze Dokument.
- `docs/architecture.md` bekommt einen Satz in Ebene 4 und eine Zeile im Verlauf.
- `tests/lint/coding-guidelines.test.ts` prüft Links, Pfade, Namen, Befehle und Länge der Seite.

</details>

## Prüfung

<details>
<summary>Checks auf dem übernommenen Commit</summary>

- [x] `npm run check:push`, durch das Team im Fork
- [x] Vom Architekten gegengelesen, Wortlaut vom Nutzer angenommen
- [x] Tests zu Doku und Skills (2.691 grün), auf dem Commit davor; danach die betroffenen erneut
- [ ] `CI grün` auf dem letzten Commit
- [ ] Regeln aus `DEFINITION_OF_DONE.md` erfüllt oder unter „Offen“ begründet

</details>

🤖 Generated with [Claude Code](https://claude.com/claude-code)

<!-- minimap-pr: pr-docs-coding-guidelines-73b28f0 -->

## Kommentare
