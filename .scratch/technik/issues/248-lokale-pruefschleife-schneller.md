---
stage: build
---

# 248: Lokale Prüfschleife schneller und stabil

**What to build:** `npm run check:fast` und `npm run check` so umbauen, dass sie auf einem Rechner mit mehreren Sessions schnell und verlässlich laufen. Grundlage ist die Messung vom 16.12.2026 (Windows, 22 Kerne, unter Last, also Obergrenzen):

- `check:fast` dauerte 3 bis 5 Minuten statt der in `AGENTS.md` genannten 20 Sekunden, fast nur Typprüfung: Vier Typprüfungen laufen nacheinander (tsc node 55 bis 122 s, vue-tsc web 95 bis 143 s, tsc e2e 18 s, tsc scripts 17 s).
- Coverage kostet etwa 40 % mehr Zeit. Mit `reportOnFailure: false` schreibt ein Lauf mit einem roten Test keine Coverage, und `quality` prüft CRAP dann still nicht.
- Ohne `MINIMAP_TEST_WORKERS` nimmt Vitest etwa 21 Worker; mehrere Sessions zugleich führten zu 51 Fehlern beim Start von Workern und vielen Fristfehlern.
- Das Projekt `lint` startet ESLint je Datei kalt (6,4 s), 70 s gesamt.
- Am Ende des Laufs stehen `interoperability.test.ts` (allein 60 s) und `native-publish.test.ts` (49 s).
- Instabil: `workflow.test.ts:88` liest die echten Tickets unter `.scratch` und wird mit dem Backlog langsamer; `App.test.ts:219` scheitert ohne Frist; die Suites in `ioSuites` bekommen ihre längeren Fristen nur in der CI.

Entscheidungen:

1. Die vier Typprüfungen laufen nebeneinander (`scripts/quality/typecheck.mjs`), in `check:fast` daneben auch die Auswahl von Vitest.
2. `incremental` nur, wenn ein Folgelauf messbar schneller ist.
3. `coverage.reportOnFailure: true`.
4. Ohne `MINIMAP_TEST_WORKERS` nimmt Vitest höchstens die Hälfte der Kerne.
5. Die Suites in `ioSuites` haben überall ihre längeren Fristen; nur der eigene, serielle Lauf bleibt der CI vorbehalten.
6. `workflow.test.ts` liest eine feste Fixture statt der echten Tickets.
7. ESLint mit Typinformation: Die Wirkung, `.vue` auszunehmen, wird gemessen und dem Nutzer zur Entscheidung vorgelegt. Gemessen: `src/renderer` 988 s mit, 70 s ohne Typinformation für `.vue`. Der Nutzer hat entschieden: `.vue` raus.
8. Die drei typbasierten Regeln prüft oxlint mit oxlint-tsgolint statt ESLint (Nutzer, 16.12.). oxlint prüft `.vue` ebenfalls nicht mit Typen (oxc-project/oxc#30135); ein Test meldet, sobald es das tut.
9. Testbarkeit der Komponenten im selben Zug (Nutzer, 16.12.): Projekt `renderer-node` für reine Renderer-Tests (`*.node.test.ts`); in `.vue` kein `switch` und höchstens 150 Skriptzeilen (Liste `longScripts` schrumpft nur); `createBusy` und die Abläufe von acht Komponenten (NativePreview, ReviewHandoff, NativeFork, DiagramTools, InboxProfileDialogs, InboxChatActions, InboxComposer, InboxNewChat) in Composables mit eingesetzten Diensten.

**Type:** task

**Status:** ready-for-agent

## Abnahmekriterien

- [ ] `npm run typecheck` startet die vier Prüfungen nebeneinander und scheitert, wenn eine scheitert.
- [ ] `check:fast` startet Typprüfung, oxlint und Vitest nebeneinander und scheitert, wenn eines scheitert.
- [ ] `coverage.reportOnFailure` ist `true`, die Vorgabe für Worker ist die Hälfte der Kerne.
- [ ] `ioSuites` haben auch lokal 15 s / 20 s.
- [ ] `workflow.test.ts` liest keine Dateien unter `.scratch/`, `App.test.ts:219` ist ursächlich behoben.
- [ ] Die zwei langsamsten Unit-Dateien sind geteilt oder kürzer.
- [ ] `AGENTS.md` und `docs/electron-testing.md` nennen die neuen Zeiten.
- [ ] Die typbasierten Regeln laufen in oxlint für `.ts`; ESLint hat keine Typinformation mehr; `tests/lint/typbasiert.test.ts` sah sie rot.
- [ ] `renderer-node` läuft in `check`, `check:fast`, `test:watch` und Stryker; reine Renderer-Tests liegen dort.
- [ ] ESLint meldet `switch` und Skripte über 150 Zeilen in `.vue`; `longScripts` nennt nur Komponenten darüber.
- [ ] Die acht Komponenten verdrahten nur; ihre Abläufe haben reine Tests in `renderer-node`.

## Comments
