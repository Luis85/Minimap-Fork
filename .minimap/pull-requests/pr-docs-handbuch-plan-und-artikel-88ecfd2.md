---
schema_version: 3
id: "pr-docs-handbuch-plan-und-artikel-88ecfd2"
title: "Handbuch: Plan und erste Artikel ohne Code"
stage: "in-review"
claim:
  status: "claimed"
  since: "2026-12-27T22:04:17.278Z"
collaborators: []
blocked_by: []
arbeitsstand: null
branch: "docs/handbuch-plan-und-artikel"
base: "main"
worktree: ".claude/worktrees/docs-backlog-pflege"
created_at: "2026-12-27T22:04:17.278Z"
updated_at: "2026-12-27T22:07:19.805Z"
github:
  number: 401
  url: "https://github.com/MichaelKayos/Minimap/pull/401"
  node_id: "PR_kwDOWAAyNc8AAAABasX-aw"
  state: "open"
  draft: true
  author: "Luis85"
  assignees:
    - "Luis85"
  labels:
    - "claimed"
    - "stage:in-review"
  milestone: null
  head_sha: "f71bf62f4c1074ee228c310be5be2c9cbc5b7f71"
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
  additions: 2129
  deletions: 2
  changed_files: 46
  commits: 1
  comments: 0
  closing_issues: []
  created_at: "2026-12-27T22:07:15Z"
  updated_at: "2026-12-27T22:07:18Z"
  closed_at: null
  merged_at: null
  merged_by: null
  synced_at: "2026-12-27T22:07:19.805Z"
---

# Handbuch: Plan und erste Artikel ohne Code

`pr-docs-handbuch-plan-und-artikel-88ecfd2` · [#401](https://github.com/MichaelKayos/Minimap/pull/401) · Stufe: in-review

## Worum es geht

**Was:** Vom Handbuch bleiben Plan, Clickdummy, zehn Tickets, die ersten sechs Artikel und die Pflegeanleitung. Der App-Code aus #109 entfällt auf Entscheidung des Nutzers.

**Nutzen:** Die Texte und der abgenommene Entwurf gehen nicht verloren, und das Handbuch lässt sich auf dem neuen App-Rahmen sauber neu bauen.

**Outcome:** Annahme: Der spätere Bau beginnt ohne neue Grundsatzfragen.

**Vorhaben:** neben der Roadmap

## Tickets

- `.scratch/user-manuals/issues/01` bis `10` · offen, von „Build“ auf `needs-triage` zurückgesetzt

## Von Hand prüfen

nichts

## Offen

- Die App zeigt noch kein Handbuch.
- Die Artikel beschreiben die App vom 18. Dezember 2026 und sind seither nicht nachgeprüft.

## Änderungen

<details>
<summary>Für Reviewer</summary>

- Nicht übernommen: alles unter `src/`, `tests/` und `scripts/`, die Build-Konfiguration und `user-manuals-manifest.json` im Stamm. Das Beispielmanifest bleibt im Clickdummy.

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

<!-- minimap-pr: pr-docs-handbuch-plan-und-artikel-88ecfd2 -->

## Kommentare
