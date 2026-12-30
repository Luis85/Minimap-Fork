---
schema_version: 3
id: "pr-fix-einmal-freigaben-30d95bf"
title: "Einmal-Freigaben mit Ablauf an einer Stelle"
stage: "in-development"
assignees:
  - "Luis85"
collaborators: []
claim:
  status: "claimed"
  since: "2026-12-30T19:58:45.998Z"
blocked_by: []
arbeitsstand: null
branch: "fix/einmal-freigaben"
base: "fix/bestandslisten-architekturregeln"
worktree: ".claude/worktrees/fix-einmal-freigaben"
created_at: "2026-12-30T19:58:45.998Z"
updated_at: "2026-12-30T19:58:45.998Z"
github: null
---

# Einmal-Freigaben mit Ablauf an einer Stelle

`pr-fix-einmal-freigaben-30d95bf` · noch nicht auf GitHub · Stufe: in-development

## Worum es geht

**Was:** Drei Freigaben mit Ablauf nutzen jetzt einen gemeinsamen Baustein: Werkzeuge einer Erweiterung, das Zeigen eines anderen Fensters und neue Ideen im Studio.

**Nutzen:** Ablauf und „nur einmal“ stehen an einer Stelle und lassen sich ohne falsche Uhr testen. Keine Route entscheidet mehr mit der Uhr.

**Outcome:** Für den Nutzer ändert sich nichts. Die Fristen bleiben 120, 60 und 3 Sekunden, im Studio bleiben höchstens acht Freigaben offen.

**Vorhaben:** Zielarchitektur

## Tickets

- vertrag-und-ipc/04

## Von Hand prüfen

- Im Studio eine Idee erzeugen und die Rückfrage erlauben: Der Entwurf entsteht wie vorher.
- Eine Session öffnen, die schon in einem anderen Fenster läuft: Das andere Fenster kommt nach vorn.

## Offen

- Baut auf #437 auf und kommt nach ihm.

## Änderungen

<details>
<summary>Für Reviewer</summary>

- Neu: `oncePermit` in `src/main/page/once-permit.ts`, die Uhr ist ein Parameter.
- Umgestellt: `extension-flow.ts`, `terminal-focus.ts` und `studio-assistants/ideation.ts`. Neue Tests zu Fristen und Grenze liefen zuerst grün am alten Code.
- Zwei kleine Unterschiede: Die Freigabe im Studio endet genau bei 60 Sekunden statt eine Millisekunde danach. Nach einem Abbruch lebt die Freigabe eines Erweiterungs-Werkzeugs nicht wieder auf.
- Die Liste der Routen mit Uhr in `tests/lint/bestand-erlaubt.ts` ist leer.

</details>

## Prüfung

<details>
<summary>Checks auf dem letzten Commit</summary>

- [x] Unit-Tests von `ipc` und `page`: 3970 bestanden, 9 übersprungen
- [x] ESLint, oxlint und Format auf den geänderten Dateien
- [x] `npm run typecheck` (Oberfläche und `src/shared` mit Tests prüft die CI)
- [x] `npm run quality:change`, kein sicherer neuer Befund
- [ ] `node tests/e2e/run.mjs --affected` nicht gelaufen, prüft die CI
- [ ] `CI grün` auf dem letzten Commit

</details>

## Kommentare
