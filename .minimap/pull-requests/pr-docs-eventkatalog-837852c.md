---
schema_version: 3
id: "pr-docs-eventkatalog-837852c"
title: "Eventkatalog: Ereignisse nachschlagen wie Operationen"
stage: "in-review"
claim:
  status: "claimed"
  since: "2026-12-30T17:28:34.575Z"
collaborators: []
blocked_by: []
arbeitsstand: null
branch: "docs/eventkatalog"
base: "main"
worktree: ".claude/worktrees/docs-eventkatalog"
created_at: "2026-12-30T17:28:34.575Z"
updated_at: "2026-12-30T17:45:37.964Z"
github:
  number: 425
  url: "https://github.com/MichaelKayos/Minimap/pull/425"
  node_id: "PR_kwDOWAAyNc8AAAABbmtrtQ"
  state: "open"
  draft: true
  author: "Luis85"
  assignees:
    - "Luis85"
  labels:
    - "claimed"
    - "stage:ideation"
  milestone: null
  head_sha: "b4da07116c6dc8f8e22850d5e17eab08c9435798"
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
  additions: 229
  deletions: 0
  changed_files: 6
  commits: 2
  comments: 0
  closing_issues: []
  created_at: "2026-12-30T17:28:38Z"
  updated_at: "2026-12-30T17:28:41Z"
  closed_at: null
  merged_at: null
  merged_by: null
  synced_at: "2026-12-30T17:28:41.356Z"
---

# Eventkatalog: Ereignisse nachschlagen wie Operationen

`pr-docs-eventkatalog-837852c` · [#425](https://github.com/MichaelKayos/Minimap/pull/425) · Stufe: in-review

## Worum es geht

**Was:** Ein Plan und drei Tickets für einen Eventkatalog, in dem Agenten nachschlagen, was in Minimap passieren kann. Gebaut wird hier noch nichts.

**Nutzen:** Heute stehen die Ereignisse für Agenten an drei Stellen, und keine erklärt sie ganz. Später gibt es einen geordneten Katalog mit Beschreibung, Beispiel und der Angabe, wofür ein Ereignis taugt.

**Outcome:** Annahme: Agenten finden das passende Ereignis selbst und warten darauf, statt immer wieder nachzusehen.

**Vorhaben:** neben der Roadmap

## Tickets

- `.scratch/agenten-zugriff/issues/79-eventkatalog-events-list-und-events-describe.md` · bereit, erster Schritt
- `.scratch/agenten-zugriff/issues/80-autopilots-events-geht-im-eventkatalog-auf.md` · offen, wartet auf Triage
- `.scratch/agenten-zugriff/issues/81-operationen-und-ereignisse-verknuepfen.md` · offen, wartet auf Triage

## Von Hand prüfen

nichts

## Offen

- `autopilots.events` entfällt erst mit der nächsten Hauptnummer der API.
- Abweichung von `DEFINITION_OF_DONE.md`: Die Tickets stehen nicht in der Prüfspalte, weil dieser PR nur Plan und Tickets liefert.
- `oxlint` lief lokal nicht durch (Speicher und Zeitgrenze); die CI muss es zeigen. `check:fast` und E2E liefen auf dem letzten Commit nicht.

## Änderungen

<details>
<summary>Für Reviewer</summary>

- Neuer Plan `.scratch/agenten-zugriff/specs/ereigniskatalog.md` mit A1 bis A6 und K1 bis K5, verlinkt in der Spec des Bereichs.
- Kein Ereignis wird umbenannt; die Freigabe je Art (E257) bleibt.

</details>

## Prüfung

<details>
<summary>Checks auf dem letzten Commit</summary>

- [ ] `npm run check:fast`
- [ ] `node tests/e2e/run.mjs --affected`
- [x] `npm run quality:change`: keine Befunde
- [x] `npm run format:check`: bestanden
- [x] Tests, die Doku und Tickets lesen: 818 bestanden
- [ ] `CI grün` auf dem letzten Commit
- [ ] Regeln aus `DEFINITION_OF_DONE.md` erfüllt oder unter „Offen“ begründet

</details>

🤖 Generated with [Claude Code](https://claude.com/claude-code)

<!-- minimap-pr: pr-docs-eventkatalog-837852c -->

## Kommentare
