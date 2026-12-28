---
schema_version: 3
id: "pr-fix-app-dienst-npm-pfad-292f53e"
title: "Der Dienst der App lässt npms Ordner aus dem PATH"
stage: "in-development"
assignees:
  - "Luis85"
collaborators: []
claim:
  status: "claimed"
  since: "2026-12-28T10:37:21.701Z"
blocked_by: []
arbeitsstand: null
branch: "fix/app-dienst-npm-pfad"
base: "feature/idee-bis-backlog"
worktree: ".claude/worktrees/docs-app-dienst-speichermangel"
created_at: "2026-12-28T10:37:21.701Z"
updated_at: "2026-12-28T10:37:21.701Z"
github: null
---

# Der Dienst der App lässt npms Ordner aus dem PATH

`pr-fix-app-dienst-npm-pfad-292f53e` · noch nicht auf GitHub · Stufe: in-development

## Worum es geht

**Was:** Wer den Dienst der App mit `npm run app:dienst -- einrichten` einrichtet, bekommt in der Unit den eigenen `PATH`, ohne die Ordner, die npm davor setzt.

**Nutzen:** Bisher fanden Agenten in der App zuerst die Programme aus `node_modules/.bin` von Minimap, auch wenn sie in einem anderen Projekt arbeiten.

**Outcome:** Annahme: Sessions in der App benutzen dieselben Programme wie ein Terminal des Nutzers. Zu erkennen daran, dass die Zeile `PATH` der Unit nach dem Einrichten keine Ordner von npm enthält.

**Vorhaben:** Von unterwegs weiterarbeiten

## Tickets

`.scratch/remote-control/issues/331-app-dienst-ohne-npm-pfade.md` · gebaut, wartet auf die CI

## Von Hand prüfen

Nichts: Der Unit-Test und eine Probe mit einem echten `npm exec` decken es ab.

## Offen

- Eine schon eingerichtete Unit ändert sich erst mit dem nächsten `einrichten`.

## Änderungen

<details>
<summary>Für Reviewer</summary>

- `pathWithoutNpm` in `scripts/lib/app-dienst.mjs`, benutzt von `setUp` in `scripts/dev/app-dienst.mjs`.
- npm schließt seinen Block immer mit `node-gyp-bin` ab. Nur davor fallen `node_modules/.bin`-Ordner weg; was dahinter steht, hat der Nutzer selbst eingetragen.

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

## Kommentare
