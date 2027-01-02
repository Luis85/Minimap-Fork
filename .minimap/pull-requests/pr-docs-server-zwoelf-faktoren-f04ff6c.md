---
schema_version: 3
id: "pr-docs-server-zwoelf-faktoren-f04ff6c"
title: "Server ohne Fenster: Prüfung nach 12-Factor mit acht Tickets"
stage: "refinement"
claim:
  status: "claimed"
  since: "2026-12-29T02:08:34.688Z"
collaborators: []
blocked_by: []
arbeitsstand: null
branch: "docs/server-zwoelf-faktoren"
base: "feature/idee-bis-backlog"
worktree: ".claude/worktrees/docs-server-zwoelf-faktoren"
created_at: "2026-12-29T02:08:34.688Z"
updated_at: "2026-12-29T02:12:16.330Z"
github:
  number: 410
  url: "https://github.com/MichaelKayos/Minimap/pull/410"
  node_id: "PR_kwDOWAAyNc8AAAABbEGvnw"
  state: "open"
  draft: true
  author: "Luis85"
  assignees:
    - "Luis85"
  labels:
    - "claimed"
    - "stage:refinement"
  milestone: null
  head_sha: "866a512391c91e04ca2b99fffc25681aeaaedeec"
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
  additions: 358
  deletions: 1
  changed_files: 10
  commits: 1
  comments: 0
  closing_issues: []
  created_at: "2026-12-29T02:12:13Z"
  updated_at: "2026-12-29T02:12:15Z"
  closed_at: null
  merged_at: null
  merged_by: null
  synced_at: "2026-12-29T02:12:16.330Z"
---

# Server ohne Fenster: Prüfung nach 12-Factor mit acht Tickets

`pr-docs-server-zwoelf-faktoren-f04ff6c` · [#410](https://github.com/MichaelKayos/Minimap/pull/410) · Stufe: refinement

## Worum es geht

**Was:** Eine Prüfung des Servers ohne Fenster (`minimap serve --remote`) nach den zwölf Faktoren, als Abschnitt in `docs/twelve-factor.md`, und acht Tickets für die Lücken, die noch keines hatten. Kein Code.

**Nutzen:** Es steht an einer Stelle, was dem Server für den dauerhaften Betrieb fehlt, was davon schon geplant ist und was bewusst anders bleibt.

**Outcome:** Annahme: Der Server läuft tagelang ohne Eingriff, und bei einer Störung zeigt das Journal die Ursache.

**Vorhaben:** neben der Roadmap

## Tickets

Neu, alle auf `needs-triage`:

- remote-control/390: Adresse und Port des Servers beim Start wählen
- remote-control/391: Das Protokoll des Servers kommt im Journal an
- remote-control/392: „Bereit“ heißt, dass der Server auch antwortet
- remote-control/393: Start und Ende des Servers haben ein Budget
- remote-control/394: Der Server startet, ohne vorher zu bauen
- remote-control/395: `minimap serve --check` prüft den Rechner, ohne zu starten
- remote-control/396: Einstellungen mit Rechten nur nach einer Änderung neu lesen
- remote-control/397: Klären, ob das Lesen des Boards aus dem Hauptthread gehört

## Von Hand prüfen

## Offen

- Die Reihenfolge der Tickets ist ein Vorschlag; der Nutzer entscheidet.
- Die Messwerte stammen von einem Rechner, die Startzeiten von wenigen Läufen.

## Änderungen

<details>
<summary>Für Reviewer</summary>

</details>

## Prüfung

<details>
<summary>Checks auf dem letzten Commit</summary>

- Nur Markdown geändert. Örtlich bestanden: 59 Testdateien, die Dokumente und Tickets lesen, Regeltests und Formatprüfung. `oxlint` brach örtlich am Speicher ab und läuft in der CI.
- [ ] `npm run check:fast`
- [ ] `node tests/e2e/run.mjs --affected`
- [ ] `npm run quality:change`
- [ ] `CI grün` auf dem letzten Commit
- [ ] Regeln aus `DEFINITION_OF_DONE.md` erfüllt oder unter „Offen“ begründet

</details>


🤖 Generated with [Claude Code](https://claude.com/claude-code)

<!-- minimap-pr: pr-docs-server-zwoelf-faktoren-f04ff6c -->

## Kommentare
