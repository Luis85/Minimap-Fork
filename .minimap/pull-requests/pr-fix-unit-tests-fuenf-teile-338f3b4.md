---
schema_version: 3
id: "pr-fix-unit-tests-fuenf-teile-338f3b4"
title: "Unit-Tests der CI in fünf statt vier Teilen"
stage: "in-development"
claim:
  status: "claimed"
  since: "2026-12-31T02:52:27.483Z"
collaborators: []
blocked_by: []
arbeitsstand: null
branch: "fix/unit-tests-fuenf-teile"
base: "main"
worktree: ".claude/worktrees/fix-unit-tests-fuenf-teile"
created_at: "2026-12-31T02:52:27.483Z"
updated_at: "2026-12-31T02:52:35.464Z"
github:
  number: 452
  url: "https://github.com/MichaelKayos/Minimap/pull/452"
  node_id: "PR_kwDOWAAyNc8AAAABbukjcg"
  state: "open"
  draft: true
  author: "Luis85"
  assignees:
    - "Luis85"
  labels:
    - "claimed"
    - "stage:in-development"
  milestone: null
  head_sha: "3615dbc9dd4474598ceccd05e25db03a5d23a942"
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
  additions: 129
  deletions: 14
  changed_files: 6
  commits: 2
  comments: 0
  closing_issues: []
  created_at: "2026-12-31T02:52:32Z"
  updated_at: "2026-12-31T02:52:34Z"
  closed_at: null
  merged_at: null
  merged_by: null
  synced_at: "2026-12-31T02:52:35.464Z"
features:
  - "testarchitektur"
---

# Unit-Tests der CI in fünf statt vier Teilen

`pr-fix-unit-tests-fuenf-teile-338f3b4` · [#452](https://github.com/MichaelKayos/Minimap/pull/452) · Stufe: in-development

## Worum es geht

**Was:** Die automatischen Prüfungen teilen die Unit-Tests unter Linux auf fünf statt vier Rechner auf.

**Nutzen:** Ein langsamer CI-Rechner bricht einen fehlerfreien Stand nicht mehr an der Zeitgrenze ab. Heute hält das Pull Requests auf, obwohl kein Test scheitert.

**Outcome:** Jeder Teil bleibt deutlich unter 15 Minuten. Zuletzt brauchte Teil 3 von 4 je nach Rechner 10,2, 14,6 oder über 15 Minuten.

**Vorhaben:** neben der Roadmap

## Tickets

- `.scratch/testarchitektur/issues/120-unit-tests-in-fuenf-teilen.md` · gebaut, die Zahlen aus diesem Lauf fehlen noch
- `.scratch/erweiterungen/issues/101-schmaler-zugang-zum-dateiwaechter.md` · nur notiert, offen

## Von Hand prüfen

nichts

## Offen

- Vitest teilt nach Dateien, nicht nach Laufzeit. Die Teile bleiben also verschieden lang.

## Änderungen

<details>
<summary>Für Reviewer</summary>

- `checks.yml`: fünf Teile, die Grenze bleibt bei 15 Minuten. Die Gesamtzahl kommt aus der Matrix und steht nur noch dort.
- Der Sammeljob führt wie bisher alle Berichte `unit-blob-*` zusammen, dort greifen die Coverage-Schwellen.
- Kein Test fällt weg.

</details>

## Prüfung

<details>
<summary>Checks auf dem letzten Commit</summary>

- [x] `tests/unit/scripts/ci-workflows.test.ts`, Regeltests, `npm run check:push`
- [ ] `CI grün` auf dem letzten Commit
- [ ] Regeln aus `DEFINITION_OF_DONE.md` erfüllt oder unter „Offen“ begründet

</details>

🤖 Generated with [Claude Code](https://claude.com/claude-code)
<!-- minimap-pr: pr-fix-unit-tests-fuenf-teile-338f3b4 -->

## Kommentare
