---
schema_version: 3
id: "pr-feature-dateien-93-97-2e157cb"
title: "Dateien lesen, beobachten und durchsuchen (dateien/93 und 97)"
stage: "in-development"
claim:
  status: "claimed"
  since: "2027-01-02T00:28:47.216Z"
collaborators: []
blocked_by: []
arbeitsstand: null
branch: "feature/dateien-93-97"
base: "feature/session-dienst"
worktree: ".claude/worktrees/feature-dateien-93-97"
created_at: "2027-01-02T00:28:47.216Z"
updated_at: "2027-01-02T00:31:14.724Z"
github:
  number: 55
  url: "https://github.com/Luis85/Minimap-Fork/pull/55"
  node_id: "PR_kwDOWhOD9c8AAAABcNGDtw"
  state: "open"
  draft: true
  author: "Luis85"
  assignees:
    - "Luis85"
  labels:
    - "stage:in-development"
    - "claimed"
  milestone: null
  head_sha: "b6e5d81513a2b558450927804c52c28558d86ff2"
  head_repository: "Luis85/Minimap-Fork"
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
    pending: 1
    skipped: 0
    failing_names: []
  additions: 69
  deletions: 0
  changed_files: 1
  commits: 1
  comments: 0
  closing_issues: []
  created_at: "2027-01-02T00:31:04Z"
  updated_at: "2027-01-02T00:31:14Z"
  closed_at: null
  merged_at: null
  merged_by: null
  synced_at: "2027-01-02T00:31:14.724Z"
---

# Dateien lesen, beobachten und durchsuchen (dateien/93 und 97)

`pr-feature-dateien-93-97-2e157cb` · [#55](https://github.com/Luis85/Minimap-Fork/pull/55) · Stufe: in-development

## Worum es geht

**Was:** Leseoperationen und Ströme für Dateien über das gemeinsame Tor anbinden.

**Nutzen:** Fenster, CLI und Agenten nutzen dieselben Dienste und Zugriffsregeln.

**Outcome:** Annahme – Dateien lassen sich auch ohne Fenster lesen, beobachten und durchsuchen. Nur das Anzeigen im Feld braucht ein Fenster.

**Vorhaben:** Minimap rund machen

## Tickets

- [dateien/93](https://github.com/Luis85/Minimap-Fork/blob/cb987fb42733c31c5202c0fd9fc6bb8b1f5b7c43/.scratch/dateien/issues/93-dateien-lesen-dokumente-bilder-pruefnotizen-und-links.md)
- [dateien/97](https://github.com/Luis85/Minimap-Fork/blob/cb987fb42733c31c5202c0fd9fc6bb8b1f5b7c43/.scratch/dateien/issues/97-dateien-beobachten-und-suchen-ordner-dateiinhalt-suche-und-v.md)

## Von Hand prüfen

Zwei Projekte öffnen. Dateien und Text suchen, einen Ordner aufklappen und eine Datei in der Vorschau ändern. Änderungen im Stream kontrollieren.

## Offen

Umsetzung und Prüfung auf Basis von #30.

## Änderungen

<details>
<summary>Für Reviewer</summary>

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

## Kommentare

<!-- minimap-pr: pr-feature-dateien-93-97-2e157cb -->

## Kommentare
