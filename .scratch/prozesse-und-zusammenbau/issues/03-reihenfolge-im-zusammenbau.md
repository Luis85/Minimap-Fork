# 03: Vorwärtsverweise im Zusammenbau auflösen

**What to build:** Entscheiden und umsetzen, wie `compose` Teile verbindet, die sich gegenseitig brauchen, ohne über Pfeilfunktionen auf Konstanten zuzugreifen, die erst weiter unten entstehen.

**Type:** grilling

**Status:** needs-triage

## Befund

- `src/main/app/compose.ts` greift vor der Deklaration zu: `later` auf `sessions` und `registry` (`:138`), `worktrees.rootsOf` (`:149`, entsteht `:213`), `sessions`, `windows`, `quitting`, `autopilot` (`:155`), `worktrees.viewsOf` (`:165`), `broadcast` (`:172`, entsteht `:199`), `registry`, `nativeSessions`, `historyGuard` (`:176-177`, entstehen `:197`, `:259`, `:284`), `sessions.schedulePush` (`:217`, entsteht `:223`).
- Dazu `let appMenu` (`:297`): Der Befehl `app.runCommand` läuft ins Leere, solange das Menü fehlt.
- Ruft ein Teil einen dieser Rückrufe schon beim Bauen, scheitert der Start mit einem `ReferenceError` und landet in `failStart` (`src/main/app/start-failure.ts:20`). Kein Typ und keine Lint-Regel zeigt das; nur Kommentare wie „Erst beim Schließen oder Wechseln gelesen“ (`compose.ts:174`) halten die Reihenfolge.
- PR #49 ändert `compose.ts` stark. Die Entscheidung kann vorher fallen, der Umbau beginnt nach dem Merge.

## Abnahmekriterien

- [ ] Die Entscheidung steht unter Comments: etwa Phasen mit ausdrücklicher Übergabe, ein spät gebundenes Objekt mit Prüfung „noch nicht bereit“, oder Umordnen, wo es geht; mit Grund.
  - Prüfung: standard · Entscheidung nennt Optionen und Grund · manual
- [ ] Nach dem Umbau greift kein Rückruf in `compose.ts` auf eine Konstante zu, die weiter unten deklariert ist, oder jeder verbleibende Fall ist im Code begründet und durch einen Test abgedeckt, der den frühen Aufruf zeigt.
  - Prüfung: standard · Durchsicht von `compose.ts` und neuer Test · manual
- [ ] Start, Abbau und Beenden verhalten sich wie vorher.
  - Prüfung: standard · `tests/unit/main/app/compose.test.ts`, `quit-flow.test.ts` grün; `npm run test:e2e:kern` grün · manual

## Comments
