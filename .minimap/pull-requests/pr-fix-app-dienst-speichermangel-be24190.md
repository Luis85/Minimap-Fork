---
schema_version: 3
id: "pr-fix-app-dienst-speichermangel-be24190"
title: "Die App übersteht Speichermangel"
stage: "in-development"
assignees:
  - "Luis85"
collaborators: []
claim:
  status: "claimed"
  since: "2026-12-28T00:23:56.352Z"
blocked_by: []
arbeitsstand: null
branch: "fix/app-dienst-speichermangel"
base: "feature/idee-bis-backlog"
worktree: ".claude/worktrees/docs-app-dienst-speichermangel"
created_at: "2026-12-28T00:23:56.352Z"
updated_at: "2026-12-28T00:23:56.352Z"
github: null
---

# Die App übersteht Speichermangel

`pr-fix-app-dienst-speichermangel-be24190` · noch nicht auf GitHub · Stufe: in-development

## Worum es geht

**Was:** Geht dem Rechner der Speicher aus, weil ein Agent etwas Großes startet, läuft die App weiter oder startet von selbst neu. Die Prüfbefehle dieses Projekts bekommen auf kleinen Linux-Rechnern eine Speichergrenze.

**Nutzen:** Bisher endete dabei die ganze App, und das Handy verlor die Verbindung, bis jemand am Rechner den Dienst startete. Danach scheitert nur der eine Befehl.

**Outcome:** Annahme: Remote Control bleibt nach einem Speichermangel ohne Zutun erreichbar. Zu erkennen daran, dass das Protokoll des Dienstes nach einem solchen Abbruch keinen Start von Hand mehr zeigt.

**Vorhaben:** Von unterwegs weiterarbeiten

## Tickets

`.scratch/remote-control/issues/329-app-ueberlebt-speichermangel.md` · gebaut, wartet auf die CI

## Von Hand prüfen

- `npm run app:dienst -- einrichten …` wiederholen, die App neu starten, dann `systemctl --user show 'app-minimap-*.scope' -p OOMPolicy`: Der Scope der neuen App nennt `continue`.

## Offen

- Der Schutz des laufenden Scopes wirkt erst nach erneutem `einrichten` und einem Neustart der App. Den Neustart nach Speichermangel kann der Dienst schon ab seinem nächsten Start.
- E2E-Läufe und ein direkter Aufruf von `oxlint` oder `npm run lint` haben keine Grenze.
- Das typbasierte `oxlint` über das ganze Repository braucht mehr als 3 GB. Neben der laufenden App bricht `check:push` auf einem Rechner mit 8 GB deshalb oft ab, mit dem Grund; diesen Teil prüft dann nur die CI.

## Änderungen

<details>
<summary>Für Reviewer</summary>

- Ursache: Electron verlegt seinen Hauptprozess in `app-minimap-<pid>.scope`. Dort gilt `OOMPolicy=stop`, nicht das `continue` der Unit. Die App endete geordnet mit Code 0, der Dienst hielt das für den Nutzer.
- `scripts/lib/app-dienst.mjs`: `keepRunning` fragt nach dem Ende `starved()` und zählt Speichermangel als Absturz, mit der vorhandenen Grenze von drei Versuchen.
- `scopeRule`: Ergänzung `app-minimap-.scope.d` mit `OOMPolicy=continue`, geschrieben von `einrichten`, gelöscht von `entfernen`.
- `scripts/lib/memory-limit.mjs` (neu), benutzt in `scripts/quality/schwer.mjs`: eigener Scope mit höchstens 60 % des Speichers und nie mehr, als frei ist (1 GB Reserve), ohne Auslagern, `oom_score_adj` 1000.
- `watch` beendet einen Befehl, der die Grenze 15 s lang fast ausfüllt: `tsgolint` stand dort sonst minutenlang.
- Übersteuern mit `MINIMAP_SPEICHERGRENZE=<MB>` oder `aus`.

</details>

## Prüfung

Örtlich grün: Unit-Tests zu Dienst, Grenze und Warteschlange, Typen von `scripts/`, ESLint und `oxlint` ohne Typregeln, Format. `check:push` brach beim typbasierten `oxlint` mangels Speicher ab; alles davor war grün. Diesen Teil prüft die CI.

<details>
<summary>Checks auf dem letzten Commit</summary>

- [ ] `npm run check:fast`
- [ ] `node tests/e2e/run.mjs --affected`
- [ ] `npm run quality:change`
- [ ] `CI grün` auf dem letzten Commit
- [ ] Regeln aus `DEFINITION_OF_DONE.md` erfüllt oder unter „Offen“ begründet

</details>

## Kommentare
