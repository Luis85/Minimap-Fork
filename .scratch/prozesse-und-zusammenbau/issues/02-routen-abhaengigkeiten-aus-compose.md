# 02: Abhängigkeiten der Routen aus `compose.ts` herausziehen

**What to build:** `handleRequests` mit dem Objekt `RouteDependencies` wandert aus `src/main/app/compose.ts` in eine eigene Datei unter `src/main/app/`, sodass `compose.ts` wieder Luft unter der Grenze von 400 Codezeilen hat.

**Type:** task

**Status:** needs-triage

## Befund

- `src/main/app/compose.ts` hat 396 Codezeilen (ESLint `max-lines`, Grenze 400). Jede neue Funktion stößt an die Grenze; `src/main/app/autopilot-parts.ts:5`, `src/main/app/unattended-start-parts.ts:3` und `src/main/app/worktree-parts.ts:5` existieren nur, „damit `compose.ts` nicht wächst“.
- `src/main/app/compose.ts:299-376`: `handleRequests` baut ein Objekt mit rund 60 Feldern und ruft `routeAll`. Das ist reines Weiterreichen und rund ein Fünftel der Datei.
- PR #49 ändert `compose.ts` stark (106 Zeilen) und bleibt bei 395 Codezeilen. Das Ticket beginnt nach dem Merge von PR #49 auf dessen Stand.

## Abnahmekriterien

- [ ] Die Abhängigkeiten der Routen entstehen in einer eigenen Datei unter `src/main/app/`; `compose.ts` ruft sie mit einer Zeile auf.
  - Prüfung: standard · `compose.ts` hat mindestens 60 Codezeilen weniger als vorher · manual
- [ ] Die Reihenfolge des Starts bleibt gleich: Routen erst nach „bereit“, vor Menü und erstem Fenster.
  - Prüfung: standard · `tests/unit/main/app/compose.test.ts` und `compose-routen.test.ts` unverändert grün · manual
- [ ] Keine neue Ausnahme in `eslint-suppressions.json`, kein neuer Befund in `npm run quality:change`.
  - Prüfung: standard · beide Läufe ohne neuen Befund · manual
- [ ] `docs/architecture.md` (Zeile zu `src/main/app/`) nennt die neue Datei.
  - Prüfung: standard · Text stimmt mit dem Code überein · manual

## Comments
