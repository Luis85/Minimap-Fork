# 03: appId dauerhaft festlegen

**What to build:** Die Kennung `local.minimap` wird vor dem ersten Release-Entwurf durch eine dauerhafte ersetzt, damit Installer, Updates und Einstellungsordner danach stabil bleiben.

**Type:** task

**Status:** needs-triage

Bezug: [Spezifikation](../spec.md) Entscheidung 9; `electron-builder.yml` (`appId`), `src/main/app/compose.ts` (`APP_USER_MODEL_ID`).

## Abnahmekriterien

- [ ] Die neue Kennung ist entschieden (Vorschlag aus dem Grilling: `io.github.michaelkayos.minimap`) und steht gleich in `electron-builder.yml` und `compose.ts`.
- [ ] Geprüft und unter `## Comments` festgehalten, was mit einem vorher installierten Test-Build passiert: unter Windows (zweite Installation daneben?), unter macOS (Einstellungsordner).
- [ ] Ist ein Weg für Tester früherer Builds nötig (alte Installation entfernen, Einstellungen übernehmen), steht er in den Release-Notes des ersten Entwurfs oder ist als Ticket angelegt.
- [ ] Taskleiste unter Windows (Blinken, Zahl) funktioniert mit der neuen Kennung im installierten Paket.

## Comments

- 2026-12-15, angelegt aus dem Grilling [01](01-grilling-release-workflow.md) (D1). Test-Builds behalten bis dahin `local.minimap`.
