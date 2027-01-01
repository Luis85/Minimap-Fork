---
schema_version: 3
id: "pr-feature-dateien-95-b0ac052"
title: "Ordner und Dateien ohne Fenster beobachten"
stage: "in-development"
assignees:
  - "Luis85"
collaborators: []
features:
  - "dateien"
claim:
  status: "claimed"
  since: "2027-01-01T18:36:03.569Z"
blocked_by: []
arbeitsstand: null
branch: "feature/dateien-95"
base: "main"
worktree: ".claude/worktrees/paket-118"
created_at: "2027-01-01T18:36:03.569Z"
updated_at: "2027-01-01T18:36:03.569Z"
github: null
---

# Ordner und Dateien ohne Fenster beobachten

`pr-feature-dateien-95-b0ac052` · noch nicht auf GitHub · Stufe: in-development

## Worum es geht

**Was:** Minimap beobachtet Ordner und Dateien jetzt für die geöffnete Umgebung statt für ein Fenster. Explorer und Vorschau nutzen diesen Weg und sehen aus wie vorher.

**Nutzen:** Wer Minimap ohne Fenster benutzt, etwa über die Kommandozeile oder mit einem Agenten, kann später Änderungen an Dateien mitverfolgen. Sichtbar wird das erst mit der Folgearbeit, die darauf aufbaut.

**Outcome:** Eine Umgebung ohne Fenster lässt sich beobachten und hinterlässt nach dem Schließen keinen laufenden Wächter. Ein Test im Zusammenbau ohne Fenster belegt das.

**Vorhaben:** Minimap rund machen

## Tickets

- `.scratch/dateien/issues/95-dateien-ohne-fenster-ordnerwaechter-und-vorschau-haengen-an.md` · gebaut, in der Prüfspalte

## Von Hand prüfen

- Explorer unter Windows und macOS: Ordner aufklappen, außerhalb der App eine Datei anlegen und löschen; die Liste folgt.
- Vorschau unter Windows und macOS: eine offene Datei außerhalb der App ändern; die Vorschau folgt.
- Eine Datei aus einem Worktree ansehen, denselben Worktree als eigene Umgebung öffnen und wieder schließen; die Vorschau folgt der Datei weiter.

## Offen

- Windows, macOS und die laufende App sind nicht geprüft.
- Dateiliste, Textsuche und Markdown-Index ohne Fenster folgen in dateien/96, die Ströme nach außen in dateien/97.
- Zusammenführen mit #34: Konflikt nur in den Kommentaren des Tickets, beide Seiten behalten. Die Wächter beendet weiter allein der Auflöser, wenn die Umgebung schließt; ein Wächter hält seine Umgebung nicht offen.
- Zusammenführen mit #30: in der Probe kein Konflikt.

## Änderungen

<details>
<summary>Für Reviewer</summary>

- Neuer Dienst `fileWatching` je Umgebung: Port `src/main/ports/file-watching.ts`, Umsetzung `src/main/explorer/file-watching.ts`.
- `watch.ts` und `preview-watch.ts` bilden nur noch Ordner und Felder eines Fensters auf Abonnements ab; Vertrag und Oberfläche sind unverändert.
- Abonnenten desselben Ordners teilen sich einen Wächter; einer Datei sieht jeder Abonnent selbst nach.
- Schließt die Umgebung, enden alle Abonnements, und danach beginnt keines mehr.
- Eine Datei aus einem Worktree hängt an der Umgebung ihres Fensters, nicht an der des Worktrees.
- Nur die Fensterroute nennt den Besitzer; andere Aufrufer sehen keine Einträge, die in Minimaps Datenordner führen.

</details>

## Prüfung

<details>
<summary>Checks auf dem letzten Commit</summary>

Gelaufen auf `3953a439`; danach kamen nur Ticket und PR-Datensatz dazu.

- [x] `npm run check:fast -- origin/main`: 4771 und 2661 Tests grün, dazu `npm run typecheck` und oxlint
- [x] `node tests/e2e/run.mjs --affected=origin/main` (Linux): alle 284 Fälle grün, zwei davon erst als gewöhnlicher Benutzer, weil Electron nicht als root startet
- [x] `npm run quality:change`: kein neuer Befund; `npm run quality:static` und 1875 Regeltests grün
- [ ] `CI grün` auf dem letzten Commit
- [ ] Regeln aus `DEFINITION_OF_DONE.md` erfüllt oder unter „Offen“ begründet

</details>

## Kommentare
