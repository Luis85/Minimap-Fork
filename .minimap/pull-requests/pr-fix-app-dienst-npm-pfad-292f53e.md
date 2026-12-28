---
schema_version: 3
id: "pr-fix-app-dienst-npm-pfad-292f53e"
title: "Der Dienst der App lässt npms Ordner aus dem PATH"
stage: "in-development"
claim:
  status: "claimed"
  since: "2026-12-28T10:37:21.701Z"
collaborators: []
blocked_by: []
arbeitsstand: null
branch: "fix/app-dienst-npm-pfad"
base: "feature/idee-bis-backlog"
worktree: ".claude/worktrees/docs-app-dienst-speichermangel"
created_at: "2026-12-28T10:37:21.701Z"
updated_at: "2026-12-28T10:39:43.254Z"
github:
  number: 405
  url: "https://github.com/MichaelKayos/Minimap/pull/405"
  node_id: "PR_kwDOWAAyNc8AAAABa1rn8g"
  state: "open"
  draft: true
  author: "Luis85"
  assignees:
    - "Luis85"
  labels:
    - "claimed"
    - "stage:in-development"
  milestone: null
  head_sha: "a7d5cb9eef0743973db2bf4019e78e699aed64b3"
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
  additions: 148
  deletions: 1
  changed_files: 6
  commits: 4
  comments: 0
  closing_issues: []
  created_at: "2026-12-28T10:39:40Z"
  updated_at: "2026-12-28T10:39:42Z"
  closed_at: null
  merged_at: null
  merged_by: null
  synced_at: "2026-12-28T10:39:43.254Z"
---

# Der Dienst der App lässt npms Ordner aus dem PATH

`pr-fix-app-dienst-npm-pfad-292f53e` · [#405](https://github.com/MichaelKayos/Minimap/pull/405) · Stufe: in-development

## Worum es geht

**Was:** Wer den Dienst der App mit `npm run app:dienst -- einrichten` einrichtet, bekommt in der Unit den eigenen `PATH`, ohne die Ordner, die npm davor setzt.

**Nutzen:** Bisher fanden Agenten in der App zuerst die Programme aus `node_modules/.bin` von Minimap, auch wenn sie in einem anderen Projekt arbeiten.

**Outcome:** Annahme: Sessions in der App benutzen dieselben Programme wie ein Terminal des Nutzers. Zu erkennen daran, dass die Zeile `PATH` der Unit nach dem Einrichten keine Ordner von npm enthält.

Dazu sind 11 lange Funktionen des Dienstes und der Speichergrenze geteilt, ohne geändertes Verhalten. „Coverage und fallow“ wird erst grün, wenn auch die übrigen 75 Funktionen aus #372 in der Basis sind.

**Vorhaben:** Von unterwegs weiterarbeiten

## Tickets

`.scratch/remote-control/issues/331-app-dienst-ohne-npm-pfade.md` · gebaut, in der Prüfspalte

`.scratch/remote-control/issues/329-app-ueberlebt-speichermangel.md` · an der laufenden App erprobt, in der Prüfspalte; nur der Nachweis kommt mit diesem PR

## Von Hand prüfen

Nichts: Der Unit-Test und eine Probe mit einem echten `npm exec` decken es ab.

## Offen

- Eine schon eingerichtete Unit ändert sich erst mit dem nächsten `einrichten`.

## Änderungen

<details>
<summary>Für Reviewer</summary>

- `pathWithoutNpm` in `scripts/lib/app-dienst.mjs`, benutzt von `setUp` in `scripts/dev/app-dienst.mjs`.
- npm schließt seinen Block immer mit `node-gyp-bin` ab. Nur davor fallen `node_modules/.bin`-Ordner weg; was dahinter steht, hat der Nutzer selbst eingetragen.
- `tests/lint/aufnahmen.test.ts` war schon auf `feature/idee-bis-backlog` rot, im Entwurf aber nicht zu sehen: Die Regel nimmt jetzt die Handyseite aus, weil sie im Browser des Geräts läuft und in keiner Aufnahme des App-Fensters steht. `NativeCodeCopy.vue` heißt dort jetzt `CodeCopy.vue`.

</details>

## Prüfung

Örtlich grün: Unit-Tests zum Dienst (42), Typen von `scripts/`, ESLint und Format der geänderten Dateien, die Regeltests aus `check:push`, `quality:change` gegen `feature/idee-bis-backlog`. `check:push` als Ganzes brach mangels Speicher ab, weil es gegen `main` 5464 Dateien prüft; das typbasierte `oxlint` prüft die CI.

<details>
<summary>Checks auf dem letzten Commit</summary>

- [ ] `npm run check:fast`
- [ ] `node tests/e2e/run.mjs --affected`
- [x] `npm run quality:change`
- [ ] `CI grün` auf dem letzten Commit
- [ ] Regeln aus `DEFINITION_OF_DONE.md` erfüllt oder unter „Offen“ begründet

</details>

🤖 Generated with [Claude Code](https://claude.com/claude-code)

<!-- minimap-pr: pr-fix-app-dienst-npm-pfad-292f53e -->

## Kommentare
