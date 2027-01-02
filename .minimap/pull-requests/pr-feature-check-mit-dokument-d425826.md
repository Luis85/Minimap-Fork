---
schema_version: 3
id: "pr-feature-check-mit-dokument-d425826"
title: "Check mit einem Markdown-Dokument"
stage: "in-development"
claim:
  status: "claimed"
  since: "2026-12-30T19:12:04.324Z"
collaborators: []
blocked_by: []
arbeitsstand: null
branch: "feature/check-mit-dokument"
base: "main"
worktree: ".claude/worktrees/check-mit-dokument"
created_at: "2026-12-30T19:12:04.324Z"
updated_at: "2026-12-30T19:13:08.080Z"
github:
  number: 434
  url: "https://github.com/MichaelKayos/Minimap/pull/434"
  node_id: "PR_kwDOWAAyNc8AAAABboXFRg"
  state: "open"
  draft: true
  author: "Luis85"
  assignees:
    - "Luis85"
  labels:
    - "claimed"
    - "stage:in-development"
  milestone: null
  head_sha: "4c330ba55d925654f2910140ce7df8c1269955a1"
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
  additions: 1435
  deletions: 94
  changed_files: 79
  commits: 6
  comments: 0
  closing_issues: []
  created_at: "2026-12-30T19:13:04Z"
  updated_at: "2026-12-30T19:13:07Z"
  closed_at: null
  merged_at: null
  merged_by: null
  synced_at: "2026-12-30T19:13:08.080Z"
---

# Check mit einem Markdown-Dokument

`pr-feature-check-mit-dokument-d425826` · [#434](https://github.com/MichaelKayos/Minimap/pull/434) · Stufe: in-development

## Worum es geht

**Was:** Ein Check kann auf ein Markdown-Dokument im Projekt verweisen, etwa die Definition of Done. Der Mensch liest es am Pull Request und akzeptiert es am Ende oder lehnt es ab.

**Für wen:** Wer Pull Requests am Handy abnimmt und dafür eine feste Liste durchgeht. Bisher ging das nur mit einer Sichtprüfung, deren ganzer Text in der Checkdatei stand.

**Nutzen:** Lesen und Entscheiden brauchen keine Freigabe und keinen eigenen Start. Das Urteil gilt für genau den gezeigten Commit; jeder neue verlangt ein neues. Agenten können es nicht geben.

**Outcome:** Annahme: Die Definition of Done wird vor dem Merge wirklich gelesen, weil sie dort steht, wo entschieden wird.

![Gebaute Handyansicht: Definition of Done in den Prüfungen, aufgeklappt, als Dokument zum Lesen und am Ende mit Ablehnen und Akzeptieren](https://raw.githubusercontent.com/MichaelKayos/Minimap/34cffbd585140520759a031d9a5f9f649f461f40/alle.png)

Gebaute Handyseite mit Testdaten.

**Vorhaben:** neben der Roadmap

## Tickets

- `.scratch/checks/issues/24-check-mit-dokument.md`

## Von Hand prüfen

- `.minimap/checks/fertig.yaml` mit `document: DEFINITION_OF_DONE.md` und `required: true` in den Ziel-Branch bringen: An jedem Pull Request steht dann „Wartet auf dich“.
- Am Handy „Lesen“ wählen und am Ende akzeptieren: Der Check ist akzeptiert, nach einem neuen Commit wartet er wieder.

## Offen

- Entscheiden geht nur am Handy, nicht im Fenster am Rechner.
- Ein Dokument kann nicht in einer Gruppe mit festen Checks stehen.
- Der Commit muss auf dem Rechner vorliegen; über 200.000 Zeichen wird nichts angezeigt.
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

<!-- minimap-pr: pr-feature-check-mit-dokument-d425826 -->

## Kommentare
