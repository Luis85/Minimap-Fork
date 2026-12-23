---
schema_version: 3
id: "pr-claude-sandbox-projekt-9ca4c4-ef5e7c0"
title: "Sandbox-Projekt: Wegwerf-Projekt anlegen, löschen und behalten"
stage: "in-development"
claim:
  status: "claimed"
  since: "2026-12-22T13:51:45.529Z"
collaborators: []
blocked_by: []
arbeitsstand: null
branch: "claude/sandbox-projekt-9ca4c4"
base: "main"
worktree: ".claude/worktrees/sandbox-projekt-9ca4c4"
created_at: "2026-12-20T07:57:16Z"
updated_at: "2026-12-23T05:43:51.430Z"
github:
  number: 278
  url: "https://github.com/MichaelKayos/Minimap/pull/278"
  node_id: "PR_kwDOWAAyNc8AAAABYalkTQ"
  state: "open"
  draft: true
  author: "Luis85"
  assignees:
    - "Luis85"
  labels:
    - "claimed"
    - "stage:in-development"
  milestone: null
  head_sha: "81dbb69ab083526f0dba754ba45be6ea5ece54b3"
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
    passing: 23
    failing: 0
    pending: 0
    skipped: 12
    failing_names: []
  additions: 15715
  deletions: 534
  changed_files: 245
  commits: 100
  comments: 0
  closing_issues: []
  created_at: "2026-12-20T07:57:16Z"
  updated_at: "2026-12-23T05:43:50Z"
  closed_at: null
  merged_at: null
  merged_by: null
  synced_at: "2026-12-23T05:43:51.430Z"
---

# Sandbox-Projekt: Wegwerf-Projekt anlegen, löschen und behalten

`pr-claude-sandbox-projekt-9ca4c4-ef5e7c0` · [#278](https://github.com/MichaelKayos/Minimap/pull/278) · Stufe: in-development

## Worum es geht

Ein Klick auf „Sandbox-Projekt“ (Startseite oder Ordnerumschalter) legt ein eingerichtetes Wegwerf-Projekt mit Git an und öffnet es. Beim Beenden löscht Minimap es wieder; mit Änderungen oder laufender Arbeit fragt es vorher: „Löschen“ oder „Behalten …“. So lässt sich etwas ausprobieren, ohne ein echtes Projekt anzufassen.

## Tickets

Alle unter `.scratch/sandbox-projekt/issues/`; 01 (Clickdummy) ist geschlossen.

- `02-sandbox-projekt-anlegen.md`: Nachprüfen
- `03-sandbox-anzeigen.md`: Nachprüfen
- `04-baustein-loeschen.md`: Nachprüfen
- `05-behalten.md`: Nachprüfen, Abweichung bei Kriterium 3 angenommen
- `06-aufraeumen-nach-absturz.md`: Nachprüfen
- `08-jederzeit-loeschen.md`: Nachprüfen, Abweichung bei Kriterium 2 angenommen
- `09-rueckfrage-beim-beenden.md`: Nachprüfen
- `07` (Beispielprojekt): offen, `needs-info`, nicht Teil dieses Inkrements

## Änderungen

- `src/main/sandbox/`: Anlegen, Erkennen, Änderungen zählen, Löschen, Behalten, Aufräumen nach einem Absturz, Beenden; zusammengebaut in `src/main/app/sandbox-*.ts`
- `src/main/adapters/app-data/folder-*.ts`: Minimaps eigene Daten zu einem Ordner löschen oder mitnehmen
- Vertrag `src/shared/contract/sandbox.ts`, Kataloge `sandbox` (de, en)
- Oberfläche: Karten der Startseite, Ordnerumschalter, Statusleiste, Rückfrage beim Beenden
- [ADR 0048](docs/adr/0048-sandbox-projekte-im-eigenen-ordner.md) (bisher 0045, beim Abgleich mit `main` neu nummeriert): eigener Sandbox-Ordner, gelöscht wird nur mit Markierung, ohne Verknüpfungen zu folgen, nie bei fremdem Schreiber; Daten der Anbieter bleiben unberührt (ADR 0028)
- `docs/sandbox-loeschen.md`, `docs/sandbox-behalten.md`: Ablauf und Grenzen
- Aufgeräumt (d9f279441): eine Funktion löscht verwaiste und offene Sandboxes, `askQuit` ist der eine Einstieg der Rückfrage beim Beenden
- Einstiegsbudget 874600 → 888300 Bytes

## Prüfung

- [x] Typen, Lint, Format und betroffene Unit-Tests
- [x] `npm run quality:change`: kein Befund
- [ ] `node tests/e2e/run.mjs --affected`: auf `37ae04f33` 227 von 228 bestanden. Gescheitert ist `sandbox-aufraeumen`, weil ein Fehler im Protokoll stand, als eine Sandbox während des Zählens gelöscht wurde. Behoben in `0ac53a834`; danach die vier Sandbox-Journeys dreimal grün, der ganze Lauf nicht wiederholt
- [ ] `CI grün` auf dem letzten Commit
- [ ] Regeln aus `DEFINITION_OF_DONE.md` erfüllt oder unten begründet

In der laufenden Dev-App unter Windows gesehen: Anlegen, Löschen aus Umschalter und Karte, Absturz mit „Verwaist“, Rückfrage beim Beenden.

## Von Hand prüfen

- „Behalten …“ mit dem Ordnerdialog des Systems, auch auf ein zweites Laufwerk
- Löschen und Behalten, während Explorer oder ein Editor den Ordner offen hat
- Löschen mit echter laufender Session und mit direktem Terminal
- `claude` im eigenen Terminal, dann beenden: Die Sandbox bleibt und heißt danach „Nicht gelöscht“
- Von Windows abmelden mit geänderter Sandbox: beim nächsten Start „Verwaist“
- Beenden aus dem Tray ohne Fenster; „Abbrechen“ bei langem Verschieben
- macOS und Linux

## Offen

- **05, Kriterium 3 (Abweichung angenommen):** „Behalten …“ nimmt ungespeicherten Text und Entwürfe mit. Das Ticket sagt „nicht mitgenommen“; der Text ginge sonst verloren.
- **08, Kriterium 2 (Abweichung angenommen):** Hält ein Programm den Ordner, schließt das Fenster und geht mit dem Grund wieder auf, statt offen zu bleiben.
- Verwaiste aus einem früheren Lauf stehen nicht in der Rückfrage beim Beenden.
- Codex und Ollama, außerhalb von Minimap gestartet, erkennt das Löschen nicht; Editoren und Dev-Server nur unter Windows, wenn sie den Ordner halten.
- Nach „Behalten …“ laufen geplante Aufträge der Sandbox nicht mehr.
- Absolute Verknüpfungen (etwa von pnpm) zeigen nach „Behalten …“ ins Leere.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

## Kommentare
