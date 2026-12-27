---
schema_version: 3
id: "pr-feature-opentelemetry-4915f3a"
title: "OpenTelemetry: herausfinden, ob und wofür es Minimap nützt"
stage: "ideation"
claim:
  status: "claimed"
  since: "2026-12-27T19:45:01.570Z"
collaborators: []
blocked_by: []
arbeitsstand: null
branch: "feature/opentelemetry"
base: "main"
worktree: ".claude/worktrees/feature-opentelemetry"
created_at: "2026-12-27T19:45:01.570Z"
updated_at: "2026-12-27T19:46:42.901Z"
github:
  number: 398
  url: "https://github.com/MichaelKayos/Minimap/pull/398"
  node_id: "PR_kwDOWAAyNc8AAAABaqxxiw"
  state: "open"
  draft: true
  author: "Luis85"
  assignees:
    - "Luis85"
  labels:
    - "claimed"
    - "stage:ideation"
  milestone: null
  head_sha: "c64e7f29194cb5b0fb498d7399880feb44603c28"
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
  additions: 138
  deletions: 0
  changed_files: 3
  commits: 1
  comments: 0
  closing_issues: []
  created_at: "2026-12-27T19:46:39Z"
  updated_at: "2026-12-27T19:46:41Z"
  closed_at: null
  merged_at: null
  merged_by: null
  synced_at: "2026-12-27T19:46:42.901Z"
---

# OpenTelemetry: herausfinden, ob und wofür es Minimap nützt

`pr-feature-opentelemetry-4915f3a` · [#398](https://github.com/MichaelKayos/Minimap/pull/398) · Stufe: ideation

## Worum es geht

**Was:** Eine Research, ob der offene Standard OpenTelemetry zu Minimap passt: um Messwerte der Agenten zu empfangen, eigene Abläufe zu messen oder Daten auf Wunsch weiterzugeben. Gebaut wird noch nichts.

**Nutzen:** Wir entscheiden mit Belegen statt aus dem Bauch und bauen nichts doppelt, was Kosten und Systemmonitor schon können.

**Outcome:** Der Nutzer kann entscheiden: bauen, kleiner anfangen, zurückstellen oder lassen. Annahme: OpenTelemetry könnte zeigen, woran ein Lauf hängt und was er kostet, wo heutige Quellen Lücken haben.

**Vorhaben:** neben der Roadmap

## Tickets

- `.scratch/opentelemetry/issues/01-nutzen-und-eignung.md` · offen

## Von Hand prüfen

nichts

## Offen

- Die Research ist noch nicht begonnen.
- Bestehende Entscheidungen begrenzen den Spielraum: keine OpenTelemetry-Konfiguration in Claude Code (`kosten`), kein Netzwerkexport der Diagnose (`systemmonitor`).
- Die Zuordnung zum Epic „Integrations“ ist ein Vorschlag.

## Änderungen

<details>
<summary>Für Reviewer</summary>

- Neuer Bereich `.scratch/opentelemetry/` mit Spec und einem Research-Ticket; kein Code.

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

<!-- minimap-pr: pr-feature-opentelemetry-4915f3a -->

## Kommentare
