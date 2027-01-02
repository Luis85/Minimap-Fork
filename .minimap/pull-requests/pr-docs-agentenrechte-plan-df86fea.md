---
schema_version: 3
id: "pr-docs-agentenrechte-plan-df86fea"
title: "Rechte und Werkzeuge der Agenten: Plan und elf Tickets"
stage: "in-review"
claim:
  status: "claimed"
  since: "2026-12-29T00:53:44.240Z"
collaborators: []
blocked_by: []
arbeitsstand: null
branch: "docs/agentenrechte-plan"
base: "main"
worktree: ".claude/worktrees/docs-backlog-pflege"
created_at: "2026-12-29T00:53:44.240Z"
updated_at: "2026-12-29T00:57:03.665Z"
github:
  number: 408
  url: "https://github.com/MichaelKayos/Minimap/pull/408"
  node_id: "PR_kwDOWAAyNc8AAAABbDL77A"
  state: "open"
  draft: true
  author: "Luis85"
  assignees:
    - "Luis85"
  labels:
    - "claimed"
    - "stage:in-review"
  milestone: null
  head_sha: "cf5200577953a8683d2c578aaf4e5f3a8d4c5b2c"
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
    skipped: 0
    failing_names: []
  additions: 411
  deletions: 0
  changed_files: 14
  commits: 1
  comments: 0
  closing_issues: []
  created_at: "2026-12-29T00:57:00Z"
  updated_at: "2026-12-29T00:57:03Z"
  closed_at: null
  merged_at: null
  merged_by: null
  synced_at: "2026-12-29T00:57:03.665Z"
---

# Rechte und Werkzeuge der Agenten: Plan und elf Tickets

`pr-docs-agentenrechte-plan-df86fea` · [#408](https://github.com/MichaelKayos/Minimap/pull/408) · Stufe: in-review

## Worum es geht

**Was:** Ein Plan mit elf Tickets: In einem neuen Projekt darf ein Agent nichts. Rechte und Werkzeuge gibt ihm Minimap, für jeden Anbieter gleich. Dazu ein Vorhaben auf der Roadmap unter „Danach“. Gebaut wird hier noch nichts.

**Nutzen:** Wer ein Projekt öffnet, bestimmt selbst, was ein Agent dort lesen, schreiben und ausführen darf.

**Outcome:** Annahme: Niemand wird davon überrascht, was ein Agent in einem Projekt durfte.

**Vorhaben:** Minimap gibt Agenten ihre Rechte

## Tickets

- `.scratch/agentenrechte/issues/01` und `02` · bereit: Test mit Claude Code und Codex, Recherche zur Abschottung
- `.scratch/agentenrechte/issues/03` bis `11` · warten auf Triage, nach beiden Ergebnissen neu zu bewerten

## Von Hand prüfen

- In `.scratch/agentenrechte/spec.md` die Entscheidungen R1 bis R5 lesen: Stimmen sie so?

## Offen

- V1 bis V4 in der Spec sind Vorschläge; entschieden werden sie mit dem Clickdummy (03).
- Ticket 11 widerspricht heute `PRODUCT.md` und ADR 0028 und braucht vorher ein eigenes ADR.

## Änderungen

<details>
<summary>Für Reviewer</summary>

- Neuer Bereich `agentenrechte` im Epic „Agentic Development“, ein Eintrag in `docs/ueberblick/roadmap.md`; nur Markdown.

</details>

## Prüfung

Örtlich: Regeltests und Format bestanden. Das typbasierte `oxlint` brach mangels Speicher ab; diesen Teil prüft die CI.

<details>
<summary>Checks auf dem letzten Commit</summary>

- [ ] `npm run check:fast`
- [ ] `node tests/e2e/run.mjs --affected`
- [ ] `npm run quality:change`
- [ ] `CI grün` auf dem letzten Commit
- [ ] Regeln aus `DEFINITION_OF_DONE.md` erfüllt oder unter „Offen“ begründet

</details>

🤖 Generated with [Claude Code](https://claude.com/claude-code)

<!-- minimap-pr: pr-docs-agentenrechte-plan-df86fea -->

## Kommentare
