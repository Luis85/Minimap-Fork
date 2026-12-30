---
schema_version: 3
id: "pr-feature-check-nummern-kollision-052f308"
title: "Doppelte Ticket- und ADR-Nummern vor dem Merge melden"
stage: "in-development"
claim:
  status: "claimed"
  since: "2026-12-30T19:29:45.682Z"
collaborators: []
blocked_by: []
arbeitsstand: null
branch: "feature/check-nummern-kollision"
base: "main"
worktree: ".claude/worktrees/check-nummern-kollision"
created_at: "2026-12-30T19:29:45.682Z"
updated_at: "2026-12-30T19:31:20.013Z"
github:
  number: 436
  url: "https://github.com/MichaelKayos/Minimap/pull/436"
  node_id: "PR_kwDOWAAyNc8AAAABbooRBQ"
  state: "open"
  draft: true
  author: "Luis85"
  assignees:
    - "Luis85"
  labels:
    - "claimed"
    - "stage:in-development"
  milestone: null
  head_sha: "95074ad6f17be677881c0570fa5ebc019c8df1a8"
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
  additions: 384
  deletions: 1
  changed_files: 6
  commits: 3
  comments: 0
  closing_issues: []
  created_at: "2026-12-30T19:31:16Z"
  updated_at: "2026-12-30T19:31:19Z"
  closed_at: null
  merged_at: null
  merged_by: null
  synced_at: "2026-12-30T19:31:20.013Z"
---

# Doppelte Ticket- und ADR-Nummern vor dem Merge melden

`pr-feature-check-nummern-kollision-052f308` · [#436](https://github.com/MichaelKayos/Minimap/pull/436) · Stufe: in-development

## Worum es geht

**Was:** Ein Check an jedem Pull Request meldet, wenn ein neues Ticket oder eine neue Architekturentscheidung eine Nummer trägt, die schon etwas anderes bezeichnet: auf `main` oder in einem anderen offenen Pull Request.

**Nutzen:** Bisher fielen solche Dopplungen nur beim Vergleich von Hand auf. Jetzt nennt der Check beide Dateien, bevor jemand zusammenführt, und Verweise zeigen auf das gemeinte Ticket.

**Outcome:** Annahme: Auf `main` kommen keine neuen doppelten Nummern hinzu.

**Vorhaben:** neben der Roadmap

## Tickets

- `.scratch/native-pull-requests/issues/39-doppelte-nummern-zwischen-offenen-pull-requests-melden.md` · teilweise gebaut, bleibt offen

## Von Hand prüfen

- Nach dem Merge den Check am Handy unter „Einstellungen“, „Checks“ einschalten: Beim nächsten Commit eines Pull Requests steht sein Ergebnis dort.

## Offen

- Verweise wie `Blocked by` auf ein anderes Ticket gleicher Nummer werden nicht gemeldet.
- Gestapelte Pull Requests sind nicht eigens getestet.
- Der Check ist keine Pflicht (`required` fehlt) und sperrt den Merge nicht.

## Änderungen

<details>
<summary>Für Reviewer</summary>

- `.minimap/checks/nummern-kollision.mjs`: ein Skript ohne eigene Importe, weil die Freigabe eines Checks nur das Skript selbst umfasst.
- `.minimap/checks/nummern-kollision.yaml`: startet bei `opened`, `commit-pushed` und `ready-for-review`.
- `.minimap/checks/` gehört dem Team: ESLint, oxlint, fallow, die Tests und der Umfang der CI lassen den Ordner aus. Der Test des Checks läuft nur von Hand.
- Von zwei offenen Pull Requests scheitert nur der mit der höheren Nummer; der andere bekommt einen Hinweis.
- Dopplungen, die es auf `main` schon gibt, zählen nicht. Ohne GitHub sind Kollisionen mit lokal bekannten Branches nur Hinweise.

</details>

## Prüfung

<details>
<summary>Checks auf dem letzten Commit</summary>

- [x] `npm run check:push` (ohne oxlint, das prüft die CI)
- [x] `node --test .minimap/checks/nummern-kollision.test.mjs`: 9 grün
- [ ] `npm run check:fast`
- [ ] `node tests/e2e/run.mjs --affected`
- [ ] `npm run quality:change`
- [ ] `CI grün` auf dem letzten Commit
- [ ] Regeln aus `DEFINITION_OF_DONE.md` erfüllt oder unter „Offen“ begründet

</details>

🤖 Generated with [Claude Code](https://claude.com/claude-code)

<!-- minimap-pr: pr-feature-check-nummern-kollision-052f308 -->

## Kommentare
