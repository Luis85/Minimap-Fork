---
schema_version: 3
id: "pr-fix-oxlint-kleiner-rechner-c2ac7c9"
title: "oxlint auf kleinen Rechnern auslassen"
stage: "in-review"
claim:
  status: "claimed"
  since: "2026-12-30T18:19:52.587Z"
collaborators: []
blocked_by: []
arbeitsstand: null
branch: "fix/oxlint-kleiner-rechner"
base: "main"
worktree: ".claude/worktrees/fix-oxlint-kleiner-rechner"
created_at: "2026-12-30T18:19:52.587Z"
updated_at: "2026-12-30T18:20:32.678Z"
github:
  number: 429
  url: "https://github.com/MichaelKayos/Minimap/pull/429"
  node_id: "PR_kwDOWAAyNc8AAAABbnh6ew"
  state: "open"
  draft: false
  author: "Luis85"
  assignees:
    - "Luis85"
  labels:
    - "claimed"
    - "stage:in-review"
  milestone: null
  head_sha: "9dabe6b959e530a4c6755807637c64406885f8d5"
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
  additions: 200
  deletions: 27
  changed_files: 17
  commits: 5
  comments: 0
  closing_issues: []
  created_at: "2026-12-30T18:20:29Z"
  updated_at: "2026-12-30T18:20:32Z"
  closed_at: null
  merged_at: null
  merged_by: null
  synced_at: "2026-12-30T18:20:32.678Z"
features:
  - "infrastructure"
---

# oxlint auf kleinen Rechnern auslassen

`pr-fix-oxlint-kleiner-rechner-c2ac7c9` · [#429](https://github.com/MichaelKayos/Minimap/pull/429) · Stufe: in-review

## Worum es geht

**Was:** Auf Rechnern mit wenig Arbeitsspeicher lassen die üblichen Prüfungen beim Entwickeln einen besonders speicherhungrigen Schritt aus und sagen das. Die automatische Prüfung auf GitHub übernimmt ihn.

**Nutzen:** Wer neben der laufenden App entwickelt, bringt sie mit diesen Prüfungen nicht mehr zum Stehen. Am 30.12.2026 ging auf einem Rechner mit 8 GB dreimal der Speicher aus, der Server stand dabei bis zu 5,5 Sekunden still.

**Outcome:** Annahme: Auf kleinen Rechnern beendet das System keinen Lauf dieser Prüfung mehr wegen Speichermangels. Erkennbar im Protokoll des Systems.

**Vorhaben:** neben der Roadmap

## Tickets

- `.scratch/infrastructure/issues/45-oxlint-auf-kleinen-rechnern-auslassen.md` · gebaut, wartet auf die CI

## Von Hand prüfen

nichts

## Offen

- Ein Fund von oxlint zeigt sich auf einem kleinen Rechner erst nach dem Push, und nur mit Pull Request. Ein Entwurf genügt.
- Wer `npx oxlint` oder `npm run lint` dort von Hand über alles startet, füllt den Speicher weiterhin. Davor warnen nur die Anleitungen und `npm run werkbank`.

## Änderungen

<details>
<summary>Für Reviewer</summary>

- Kein Produktcode. `check:push` und `check:fast` lassen den Schritt oxlint aus, wenn `isSmallMachine()` gilt (höchstens 12 GB oder `MINIMAP_KLEINER_RECHNER=1`), nie in der CI
- `oxlintSteps` und `skippedChecks` in `scripts/lib/parallel-steps.mjs`: ein Ort für den Schritt und für die Zeile „übersprungen, prüft die CI“
- `npm run werkbank` nennt es und beachtet jetzt `MINIMAP_KLEINER_RECHNER`
- Anleitungen: `AGENTS.md`, `docs/howto/`

</details>

## Prüfung

<details>
<summary>Checks auf dem letzten Commit</summary>

- [x] Unit-Tests der betroffenen Skripte (71), Typen der Skripte und dieser Tests
- [x] `npm run check:push` auf einem Rechner mit 8 GB: 30 s, oxlint als übersprungen gemeldet
- [x] `npm run quality:change`
- [x] Unabhängig gegengelesen, Befunde behoben
- [ ] `npm run check:fast` als Ganzes: hier nicht gelaufen, nur seine Teile
- [ ] `node tests/e2e/run.mjs --affected`: entfällt, kein Produktcode
- [ ] `CI grün` auf dem letzten Commit

</details>

🤖 Generated with [Claude Code](https://claude.com/claude-code)

<!-- minimap-pr: pr-fix-oxlint-kleiner-rechner-c2ac7c9 -->

## Kommentare
