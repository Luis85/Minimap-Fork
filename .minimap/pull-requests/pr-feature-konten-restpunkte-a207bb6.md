---
schema_version: 3
id: "pr-feature-konten-restpunkte-a207bb6"
title: "Konten: Restpunkte (Worktrees, laufende Sessions, geplante Prüfungen)"
stage: "in-development"
assignees:
  - "Luis85"
collaborators: []
claim:
  status: "claimed"
  since: "2026-12-24T15:17:57.647Z"
blocked_by: []
arbeitsstand: null
branch: "feature/konten-restpunkte"
base: "main"
worktree: ".claude/worktrees/feature-konten-restpunkte"
created_at: "2026-12-24T15:17:57.647Z"
updated_at: "2026-12-24T15:17:57.647Z"
github: null
---

# Konten: Restpunkte (Worktrees, laufende Sessions, geplante Prüfungen)

`pr-feature-konten-restpunkte-a207bb6` · noch nicht auf GitHub · Stufe: in-development

## Worum es geht

Schließt die Grenzen, die „Konten je Projekt“ (#356) offen ließ. Kontoauswahl und Standardkonto gelten jetzt in jedem Worktree eines Projekts, wo immer er liegt. Ein ausgeschaltetes Konto weckt keine Session mehr, und Nachrichten, Team und geplante Prüfungen nennen es als Grund. Dazu die Entscheidungen D23 bis D30 aus dem Grilling zu den Restpunkten.

## Tickets

- `.scratch/mehrere-konten/issues/21-worktrees-folgen-ihrem-projekt.md`: gebaut
- `.scratch/mehrere-konten/issues/22-laufende-sessions-ausgeschalteter-konten.md`: gebaut
- `.scratch/mehrere-konten/issues/23-nachrichten-und-pruefungen-ausgeschalteter-konten.md`: gebaut
- 12, 13, 16, 17 neu zugeschnitten, 24 (Abnahme Windows und macOS) angelegt

## Änderungen

- Port `src/main/ports/project-places.ts` und Adapter `src/main/adapters/node-files/project-places.ts`: Worktree → Hauptprojekt, aus Dateien gelesen, ohne `git`. Regel in `src/shared/accounts/project-choice.ts`.
- `accountStop` (Grund oder nichts) ersetzt `accountOn` (ja oder nein) in der Ordnerregel und an allen Aufrufern. Neuer Grund `project-unknown`, wenn das Projekt eines Worktrees nicht feststellbar ist.
- `src/main/ipc/routes/terminal.ts`: Anhängen weckt keine Session ohne Prozess, deren Konto aus ist.
- Nachrichten warten mit dem Grund auf „Erneut“; geplante Prüfungen bleiben an und laufen einmal nach.
- `.scratch/mehrere-konten/research/konten/limit-zeile.mjs`: Der Nutzer sammelt damit den Aufbau einer echten Limit-Zeile für Ticket 17.
- `docs/breaking-changes.md`, `docs/architecture.md`.

## Prüfung

- [ ] `CI grün` auf dem letzten Commit
- Lokal: Typen des Hauptprozesses, alle betroffenen Tests der Projekte `node` und `node-io`, oxlint über die geänderten Dateien. Der volle oxlint-Lauf scheitert auf diesem Rechner am Speicher.

## Von Hand prüfen

- Abnahme mit echten Konten unter Linux (Ticket 13), auch in einem Worktree an einem eigenen Ort.

## Offen

- Submodule und Worktrees eines bloßen Repositorys gelten als eigene Projekte (D23).
- Dass `claude attach` eine Session ohne Prozess weckt, ist aus dem Code gelesen, nicht beobachtet.

## Kommentare
