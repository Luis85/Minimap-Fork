---
schema_version: 3
id: "pr-feature-kit-pruefung-2f22c9e"
title: "check:push prüft, ob die Vorlage des Projekt-Kits aktuell ist"
stage: "in-development"
claim:
  status: "claimed"
  since: "2027-01-01T21:56:24.540Z"
collaborators: []
blocked_by: []
arbeitsstand: null
branch: "feature/kit-pruefung"
base: "main"
worktree: ".claude/worktrees/feature-kit-pruefung"
created_at: "2027-01-01T21:56:24.540Z"
updated_at: "2027-01-01T21:56:48.866Z"
github:
  number: 475
  url: "https://github.com/MichaelKayos/Minimap/pull/475"
  node_id: "PR_kwDOWAAyNc8AAAABcLb8mA"
  state: "open"
  draft: true
  author: "Luis85"
  assignees:
    - "Luis85"
  labels:
    - "claimed"
    - "stage:in-development"
  milestone: null
  head_sha: "cad0f4533c10202cb81999593fbad275412eb2fa"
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
    skipped: 6
    failing_names: []
  additions: 112
  deletions: 6
  changed_files: 8
  commits: 2
  comments: 0
  closing_issues: []
  created_at: "2027-01-01T21:56:45Z"
  updated_at: "2027-01-01T21:56:47Z"
  closed_at: null
  merged_at: null
  merged_by: null
  synced_at: "2027-01-01T21:56:48.866Z"
---

# check:push prüft, ob die Vorlage des Projekt-Kits aktuell ist

`pr-feature-kit-pruefung-2f22c9e` · [#475](https://github.com/MichaelKayos/Minimap/pull/475) · Stufe: in-development

## Worum es geht

**Was:** `npm run check:push` prüft jetzt auch, ob die erzeugte Vorlage des Projekt-Kits zum Quelltext passt. Einzeln geht es mit `npm run kit:check`.

**Nutzen:** Eine vergessene neue Vorlage fällt vor dem Push nach einer halben Sekunde auf, nicht erst nach etwa 20 Minuten in der CI. So geschehen in #474.

**Outcome:** Die CI wird nicht mehr rot, nur weil `npm run kit:build` fehlte, sofern vorher `check:push` lief.

**Vorhaben:** Auftrag des Nutzers vom 1. Januar 2027, Ticket infrastructure/48.

## Tickets

- [infrastructure/48](https://github.com/MichaelKayos/Minimap/blob/feature/kit-pruefung/.scratch/infrastructure/issues/48-projekt-kit-vor-dem-push-pruefen.md): `check:push` meldet eine veraltete Vorlage des Projekt-Kits

## Von Hand prüfen

Nichts.

## Offen

Nichts.

## Änderungen

<details>
<summary>Für Reviewer</summary>

- `scripts/package/project-kit-bundle.mjs --pruefen` baut wie `kit:build`, vergleicht und schreibt nichts.
- Der Schritt läuft immer: Was das Kit bündelt, ergibt sich aus den Importen; eine Liste von Pfaden würde veralten.
- Der Unit-Test in der CI bleibt als letztes Netz.

</details>

## Prüfung

<details>
<summary>Checks auf dem letzten Commit</summary>

- [x] `npm run kit:check` mit aktueller Vorlage (Ende 0) und mit veralteter (Ende 1)
- [ ] `npm run check:push`
- [ ] `tests/unit/scripts/check-push.test.ts`
- [ ] `CI grün` auf dem letzten Commit

</details>

🤖 Generated with [Claude Code](https://claude.com/claude-code)

<!-- minimap-pr: pr-feature-kit-pruefung-2f22c9e -->

## Kommentare
