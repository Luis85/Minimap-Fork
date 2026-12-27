---
schema_version: 3
id: "pr-docs-ueberlasteter-anbieter-3455354"
title: "Ticket: Überlasteten Anbieter an der Session zeigen"
stage: "in-review"
claim:
  status: "claimed"
  since: "2026-12-27T22:27:10.023Z"
collaborators: []
blocked_by: []
arbeitsstand: null
branch: "docs/ueberlasteter-anbieter-ticket"
base: "main"
worktree: "../Minimap.worktrees/session-a4f1"
created_at: "2026-12-27T22:27:10.023Z"
updated_at: "2026-12-27T22:51:31.648Z"
github:
  number: 402
  url: "https://github.com/MichaelKayos/Minimap/pull/402"
  node_id: "PR_kwDOWAAyNc8AAAABasnEJQ"
  state: "open"
  draft: false
  author: "Luis85"
  assignees:
    - "Luis85"
  labels:
    - "claimed"
    - "stage:in-review"
  milestone: null
  head_sha: "9b2cf72748c21adf424b30d14afdfa14ddcc5ab5"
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
    passing: 2
    failing: 0
    pending: 0
    skipped: 21
    failing_names: []
  additions: 147
  deletions: 0
  changed_files: 2
  commits: 3
  comments: 0
  closing_issues: []
  created_at: "2026-12-27T22:28:24Z"
  updated_at: "2026-12-27T22:51:31Z"
  closed_at: null
  merged_at: null
  merged_by: null
  synced_at: "2026-12-27T22:51:31.648Z"
---

# Ticket: Überlasteten Anbieter an der Session zeigen

`pr-docs-ueberlasteter-anbieter-3455354` · [#402](https://github.com/MichaelKayos/Minimap/pull/402) · Stufe: in-review

## Worum es geht

**Was:** Ein Ticket fürs Backlog: Minimap soll an der Session zeigen, wenn der Anbieter überlastet ist und Claude Code auf den nächsten Versuch wartet. Gebaut wird hier noch nichts.

**Nutzen:** Wer auf eine Session schaut, sieht heute nicht, ob sie hängt oder nur wartet. Der Hinweis würde das in Worten sagen.

**Outcome:** Annahme: Niemand bricht einen Lauf ab, der nur auf den Anbieter wartet.

**Vorhaben:** neben der Roadmap

## Tickets

- `.scratch/sessions/issues/98-ueberlasteten-anbieter-anzeigen.md` · offen, wartet auf Triage

## Von Hand prüfen

nichts

## Offen

- Vor dem Bau zu klären: Schreibt Claude Code die Fehlerzeile sofort oder erst nach dem Warten? Kommt sie erst danach, trägt die Anzeige in dieser Form nicht.

## Änderungen

<details>
<summary>Für Reviewer</summary>

- Ein neues Ticket im Bereich Sessions, hervorgegangen aus der OpenTelemetry-Research (#398); kein Code.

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

<!-- minimap-pr: pr-docs-ueberlasteter-anbieter-3455354 -->

## Kommentare
