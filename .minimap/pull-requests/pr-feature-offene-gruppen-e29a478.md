---
schema_version: 3
id: "pr-feature-offene-gruppen-e29a478"
title: "Offene Gruppen für Checks"
stage: "in-development"
claim:
  status: "claimed"
  since: "2026-12-30T19:50:52.557Z"
collaborators: []
blocked_by: []
arbeitsstand: null
branch: "feature/offene-gruppen"
base: "main"
worktree: ".claude/worktrees/offene-gruppen"
created_at: "2026-12-30T19:50:52.557Z"
updated_at: "2026-12-30T19:51:19.365Z"
github:
  number: 438
  url: "https://github.com/MichaelKayos/Minimap/pull/438"
  node_id: "PR_kwDOWAAyNc8AAAABbo7GrA"
  state: "open"
  draft: true
  author: "Luis85"
  assignees:
    - "Luis85"
  labels:
    - "claimed"
    - "stage:in-development"
  milestone: null
  head_sha: "75be171e831bbd87ec7d22b412c8e7218c4d1b16"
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
    skipped: 9
    failing_names: []
  additions: 1299
  deletions: 145
  changed_files: 76
  commits: 5
  comments: 0
  closing_issues: []
  created_at: "2026-12-30T19:51:16Z"
  updated_at: "2026-12-30T19:51:18Z"
  closed_at: null
  merged_at: null
  merged_by: null
  synced_at: "2026-12-30T19:51:19.365Z"
---

# Offene Gruppen für Checks

`pr-feature-offene-gruppen-e29a478` · [#438](https://github.com/MichaelKayos/Minimap/pull/438) · Stufe: in-development

## Worum es geht

**Was:** Ein Projekt kann leere Gruppen anlegen, etwa „Akzeptanzkriterien“. Sie stehen an jedem Pull Request, und dort ergänzen und ändern Mensch und Agent ihre Checks, solange er offen ist.

**Für wen:** Wer Pull Requests am Handy abnimmt und Kriterien erst während der Arbeit festlegt, und Agenten, die sie dabei ergänzen.

**Nutzen:** Jeder Pull Request hat denselben festen Platz für seine eigenen Kriterien. Ist die Gruppe Pflicht, sperrt sie den Merge in Minimap, bis alle ihre Checks bestanden sind, auch solange sie leer ist. Aus einer Pflicht-Gruppe kann ein Agent keinen Check löschen oder herausnehmen.

**Outcome:** Annahme: Kein Pull Request wird mehr übernommen, ohne dass jemand seine Akzeptanzkriterien aufgeschrieben hat.

![Gebaute Handyansicht: Gruppe anlegen, Gruppe in den Einstellungen, gefüllte und leere Gruppe an einer Arbeit, Check in die Gruppe hinzufügen](https://raw.githubusercontent.com/MichaelKayos/Minimap/77b7864a21765a165b82e71ff3d238df721f8175/alle.png)

Gebaute Handyseite mit Testdaten.

**Vorhaben:** neben der Roadmap

## Tickets

- `.scratch/checks/issues/25-offene-gruppen.md`

## Von Hand prüfen

- Am Handy unter „Einstellungen“, „Checks“ eine Gruppe anlegen: Sie steht danach an jedem Pull Request als „Noch leer“.
- Dort einen Check hinzufügen und beurteilen: Die Gruppe ist erst bestanden, wenn alle ihre Checks es sind.

## Offen

- Die Datei einer neuen Gruppe committet Minimap nicht selbst. Auf diesem Rechner gilt sie sofort, für andere, sobald sie im Ziel-Branch liegt.
- Am Handy lässt sich eine Gruppe ändern, aber nicht löschen.
- Wer einen Check ergänzt hat, steht nicht dabei.
- Im Fenster am Rechner stehen die Checks einer Gruppe neben ihr statt in ihr.
- Der Ablauf ist mit Testdaten und Unit-Tests geprüft, aber noch an keinem echten Pull Request gesehen.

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

🤖 Generated with [Claude Code](https://claude.com/claude-code)

<!-- minimap-pr: pr-feature-offene-gruppen-e29a478 -->

## Kommentare
