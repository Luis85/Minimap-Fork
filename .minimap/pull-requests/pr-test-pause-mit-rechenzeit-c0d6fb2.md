---
schema_version: 3
id: "pr-test-pause-mit-rechenzeit-c0d6fb2"
title: "Der Test nennt, was die App im längsten Halt tat"
stage: "in-development"
claim:
  status: "claimed"
  since: "2027-01-01T00:08:22.944Z"
collaborators: []
blocked_by: []
arbeitsstand: null
branch: "test/pause-mit-rechenzeit"
base: "main"
worktree: ".claude/worktrees/test-pause-mit-rechenzeit"
created_at: "2027-01-01T00:08:22.944Z"
updated_at: "2027-01-01T00:08:29.707Z"
github:
  number: 465
  url: "https://github.com/MichaelKayos/Minimap/pull/465"
  node_id: "PR_kwDOWAAyNc8AAAABb-ISbA"
  state: "open"
  draft: true
  author: "Luis85"
  assignees:
    - "Luis85"
  labels:
    - "claimed"
    - "stage:in-development"
  milestone: null
  head_sha: "3a0c21791b8a840e0d6dbf0a99eb4c974c054c40"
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
  additions: 278
  deletions: 16
  changed_files: 8
  commits: 2
  comments: 0
  closing_issues: []
  created_at: "2027-01-01T00:08:26Z"
  updated_at: "2027-01-01T00:08:29Z"
  closed_at: null
  merged_at: null
  merged_by: null
  synced_at: "2027-01-01T00:08:29.707Z"
---

# Der Test nennt, was die App im längsten Halt tat

`pr-test-pause-mit-rechenzeit-c0d6fb2` · [#465](https://github.com/MichaelKayos/Minimap/pull/465) · Stufe: in-development

## Worum es geht

**Was:** Der Test mit vielen Sessions sagt jetzt bei einem zu langen Halt, wie viel die App darin selbst rechnete und welche Funktionen liefen.

**Nutzen:** Ein seltener roter Lauf lässt sich einordnen, statt ihn nur zu wiederholen: eigene Arbeit, Warten auf die Festplatte oder ein stehender Rechner.

**Outcome:** Der nächste Ausfall nennt seine Ursache in der Fehlermeldung.

**Vorhaben:** neben der Roadmap

## Tickets

- `remote-control/542` · erstes Kriterium; das Ticket bleibt offen

## Von Hand prüfen

nichts

## Offen

- Die Ursache der zwei Ausfälle ist noch nicht belegt. Ein erster Lauf auf dem Entwicklungsrechner zeigte 127 ms, davon 35 ms Rechenzeit, am meisten Zeit in `fsync`.
- Die Grenze von 500 ms und die Messgröße sind unverändert.

## Änderungen

<details>
<summary>Für Reviewer</summary>

- `tests/e2e/support/main-pauses.mjs`: Ein Takt von 10 ms hält je Pause Uhrzeit und `process.threadCpuUsage()` fest, ein CPU-Profil (Abtastung 2 ms) nennt die Funktionen im Fenster der längsten Pause.
- Das Profil beginnt vor der Messung und endet danach; sein Start und Ende zählen nicht mit. Es läuft aber während der Messung mit und kostet etwas Zeit.
- Kein Produktcode geändert.

</details>

## Prüfung

<details>
<summary>Checks auf dem letzten Commit</summary>

- [x] Nachgestellter Halt: Rechenschleife und angehaltener Thread werden unterschieden
- [x] Raster-Test einmal örtlich grün
- [ ] `CI grün` auf dem letzten Commit
- [ ] Regeln aus `DEFINITION_OF_DONE.md` erfüllt oder unter „Offen“ begründet

</details>

🤖 Generated with [Claude Code](https://claude.com/claude-code)

<!-- minimap-pr: pr-test-pause-mit-rechenzeit-c0d6fb2 -->

## Kommentare
