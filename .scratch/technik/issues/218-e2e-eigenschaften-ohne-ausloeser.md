# 218: E2E-Prüfungen ohne Auslöser nach tests/e2e/eigenschaften/

**What to build:** Die Fälle aus 05b, 05c, 09 und 23-app-schema werden eingeordnet. Prüfungen ohne Auslöser durch den Nutzer (Last, `app://` mit CSP, Diagnose, Startprotokoll, weniger Bewegung) ziehen nach `tests/e2e/eigenschaften/`, der Rest wird Journey im passenden Job, nach unten verschoben oder gestrichen.

**Type:** task

**Blocked by:** 207, 208, 209, 210, 211, 212, 213, 214, 215, 216, 217

**Status:** ready-for-agent

Strategie: `docs/e2e-teststrategie.md`. Rezept: `docs/howto/e2e-journey.md`. Plan: `.scratch/technik/specs/e2e-journeys.md`. Abschnitt „Was keine Journey ist“ der Strategie. Eigene Dateien: 05b-raster-anhaengen-und-last, 05c-raster-zwanzig-kacheln, 09-diagnose-und-menue, 23-app-schema.

## Abnahmekriterien

- [ ] Unter `## Comments` steht die Bestandstabelle: jeder Fall der vier Dateien → Eigenschaft, 1 (Journey im Job …), 2 (nach unten) oder 3 (streichen) → Ziel.
- [ ] In `tests/e2e/eigenschaften/` liegt nur, was keinen Auslöser durch den Nutzer hat. Jede Datei nennt oben in einem Satz die Eigenschaft, die sie prüft.
- [ ] Fälle mit Auslöser liegen als Journey im Ordner ihres Jobs nach dem Rezept.
- [ ] Bilder, die die eigenen Dateien mit `readmeShot` machen, entstehen weiter.
- [ ] Die vier Dateien unter `tests/e2e/fake/` sind gelöscht, `minimumPassed.fake` ist als Untergrenze mit 10 % Puffer neu gesetzt.
- [ ] `npm run test:e2e -- --stage=fake` und `npm run check` laufen grün.

## Comments

- 2026-12-14, übergeben von technik/207: „das Fenster misst wie in der CI 1024 × 684 (technik/191)“, `tests/e2e/fake/01-erster-start.e2e.mjs:9`. Eine Prüfung ohne Auslöser durch den Nutzer (Größe des ersten Fensters), darum eine Eigenschaft. Die Datei enthält nur noch diesen Fall; er läuft als erster des Laufs mit dem ersten Fenster, was in `eigenschaften/` (nach `fake/` und `jobs/` sortiert) nicht mehr gilt: Dort vorher prüfen, ob Fenster und Maße nach den Journeys noch dieselben sind. Der Kommentar in `tests/e2e/fixtures/fixtures.mjs:122` („Der erste Fall prüft die Seite „claude fehlt““) stimmt seit technik/207 nicht mehr: Die Journey „Projekt aufnehmen › Claude Code nachinstallieren“ startet die App selbst ohne `claude` neu; `claude-fehlt` am Anfang räumt jetzt der erste Rahmen `nordlicht()` weg.
- 2026-12-14, übergeben von technik/212: `tests/e2e/fake/04-workflow-board.e2e.mjs:47`, Fall „hält Filter, Liste, Details und schmales Fenster in ihrem Platz (workflow-board/28, 46)“. Maße des Workflow-Boards im echten Fenster (Schalter „Nur offene“ springt nicht, Liste neben den Details bei 1200 px ohne seitliches Rollen, Aktionen bei 1200 × 800 in einer Zeile, 640 px ohne Überlauf). happy-dom misst kein Layout, darum kein Komponententest; einen eigenen Auslöser hat der Fall nicht. Er gehört zu den Eigenschaften; die Datei behält nur ihn und braucht `tests/e2e/support/workflow-board.mjs` (`card`, `closeDetails`, `details`, `useBoardTickets`).
- 2026-12-14, übergeben von technik/217: „legt nach einem Absturz des Hauptprozesses einen Bericht in der Ablage von Crashpad ab“, `tests/e2e/fake/24-absturzberichte.e2e.mjs:29`. Den Absturz löst der Treiber aus (`host.process.crashMain()`), kein Nutzer; geprüft wird, dass Crashpad den Bericht in einem Ordner ablegt, den `pruneCrashReports` kennt (`CRASH_REPORT_FOLDERS` in `src/main/adapters/electron/diagnostics-prune.ts`). Das ist eine Eigenschaft, keine Journey von Job 12. Die Datei bleibt unverändert stehen, mit ihrer Hilfe `filesUnder`; der Fall startet die App am Ende neu (`restartApp`).
- 2026-12-14, übergeben von technik/216: drei Fälle in `tests/e2e/fake/28-shell-oeffnen.e2e.mjs`, Last einer Shell ohne eigenen Auslöser durch den Nutzer (die Strategie nennt „5 MB Ausgabe“ unter den Eigenschaften): „misst die Ausgabe einer Shell unter Last: Fenster und andere Shell bleiben bedienbar“ (`28-shell-oeffnen.e2e.mjs:34`, vorher `:101`), „neu laden mitten in einer angehaltenen Flut: Die Shell bleibt, der Helfer hängt nicht, eine neue Shell meldet sich“ (`:119`, vorher `:186`), „hält eine Shell ohne Ende aus (wie yes): Echo, Ereignisschleifen und Speicher bleiben in Grenzen“ (`:159`, vorher `:226`). Die Datei enthält nur noch diese drei mit `screenOf` und `shellIds`; das Öffnen einer Shell prüft Job 11 (`tests/e2e/jobs/11-eine-shell-nutzen/`). Gelaufen am 14. Dezember 2026 unter Windows: 3 bestanden, 44 s.
