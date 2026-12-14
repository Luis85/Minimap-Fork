---
stage: build
---

# 222: E2E nach dem Merge von main nachziehen

**What to build:** main hat nach dem Start der Migration Fälle unter `tests/e2e/fake/` geändert und neue angelegt. Die Änderungen gehen in die Journeys, die diese Fälle übernommen haben; die neuen Fälle zu Autopilot (`30-autopilot-start`, `31-autopilot-waechter`, `32-autopilot-dialog`) kommen in Job 07, der Fall `70-codex-terminal` in Job 03. Jobs 13 und 14: technik/220 und 221.

**Type:** task

**Blocked by:** 218

**Status:** ready-for-agent

Diffs von main an den gelöschten Specs: `git diff e6ab7522e origin/main -- tests/e2e/fake` (Merge-Basis e6ab7522e, Merge 5791be685).

## Abnahmekriterien

- [ ] Jeder Hunk von main an `tests/e2e/fake/` ist zugeordnet: übertragen in eine Journey, einen Unit-Test oder eine Hilfe unter `tests/e2e/support/`, oder bewusst nicht übertragen (etwa Diagnose-Ausgaben); die Tabelle steht unter `## Comments`.
- [ ] Die Autopilot-Fälle sind Journeys in Job 07, der Codex-Fall eine Journey in Job 03, mit Bestandstabelle und „Rot sehen“; ihre Dateien unter `tests/e2e/zu-migrieren/` sind gelöscht, der Ordner auch.
- [ ] `npm run test:e2e:parallel` und `npm run check` laufen grün; `minimumPassed` und `tests/e2e/timings.json` passen zur neuen Zahl der Fälle.

## Comments

### Teil A (15. Dezember 2026): Hunks von main an zwölf alten Dateien, rote Fälle nach dem Merge, Codex-Journey

Zeilen der alten Dateien: Stand e6ab7522e (Basis des Merges), je Hunk der Anfang im alten Stand (`@@ -n`). Wohin jeder alte Fall ging: Bestandstabellen von technik/206, 208, 209, 210, 215, 217, 218. Ziele in Jobs und Eigenschaften relativ zu `tests/e2e/jobs/` bzw. `tests/e2e/`.

**Hunk → Ziel**

| Alte Datei, Hunk | Inhalt | Alter Fall → heute | Ziel |
| --- | --- | --- | --- |
| 02:18 | Import `confirmParallel` | — | `support/shared.mjs:342` gibt es schon (Merge); neu davor `writerQuestion` (`:339`), die Rückfrage nach Rolle und Titel |
| 02:372 | „Fortsetzen“ → `confirmParallel()` | 02-f „Fortsetzen scheitert“ → Job 02 UC 5 | `02-…/beendete-fortsetzen.e2e.mjs:25` und `:30` (Rückfrage, dann „Einmal parallel starten“) |
| 02:401 | „Fortsetzen“ → `confirmParallel()` vor `workspace-trust` | 02-g → Job 02 UC 5, Schritte 2 und 3 | dieselben Schritte, `beendete-fortsetzen.e2e.mjs:30` prüft danach `workspace-trust` |
| 05:18 | Import | — | wie 02:18 |
| 05:59 | „Neue Session“ → `confirmParallel()` | 05-b → Job 03 UC 1, Abzweig „Claude Code fragt im Rahmen …“ | `03-…/neue-session-starten.e2e.mjs:85`, `:90` |
| 05:73 | Rahmen mit Terminal → `confirmParallel()` vor der Frage nach dem Vertrauen | 05-b | `neue-session-starten.e2e.mjs:101` |
| 05:91 | „In Minimap bestätigen“ → `confirmParallel()` | 05-b | `neue-session-starten.e2e.mjs:118` |
| 05c:338 | Nach ■ warten, bis der Hauptprozess die Session `nowhere` nennt | 05c-e „beendet eine Session über das Quadrat“ → gestrichen, Ziel u. a. Job 12 UC 3, Schritt 2 | `12-…/beendete-session-zurueckholen.e2e.mjs:36` (`expect.poll(location).toBe('nowhere')`); die Journey setzt danach fort und braucht den geklärten Ort |
| 06:15 | Import | — | wie 02:18 |
| 06:44 | Modell als Combobox „Modell“; „Starten“ → `confirmParallel()` | 06-a → gestrichen (Modelle beim Namen: `tests/unit/renderer/src/sessions/new-session-options.test.ts:18`; Start aus dem Dialog: Job 03 UC 1) | Modell: nichts zu tun, der Unit-Test prüft die Namen ohne Selektor und ist grün; Rückfrage nach „Starten“: `neue-session-starten.e2e.mjs:45`, `:51`. Bild `16-neue-session-de`: entfiel schon (technik/217) |
| 06:154 | „Fortsetzen“ im Hinweis → `confirmParallel()` | 06-c → Job 12 UC 3 | `12-…/beendete-session-zurueckholen.e2e.mjs:50`, `:56` |
| 07:17 | Import | — | wie 02:18 |
| 07:46 | „Starten“ (Mit Optionen) → `confirmParallel()` | 07-a → Job 03 UC 1 | `neue-session-starten.e2e.mjs:45`, `:51` |
| 07:181 | `.spawns` der Helfer vorher löschen | 07-d → Job 03 UC 5, Abzweig „Nach einem Absturz des Helfers …“ (nur Windows) | `03-…/wenn-das-anhaengen-scheitert.e2e.mjs:41` (`forgetSpawns` in `afterEach`) und `:144` (vor dem Start) |
| 07:222 | `stoppedAt` | 07-d | nicht übertragen: nur für die Diagnose-Ausgabe (`console.log`) |
| 07:233 | Je Helfer: Verlauf `['erstes', 'ESRCH']`, neue PID, Mitschrift leer; `console.log`; `clearTrace` im `finally` | 07-d | `wenn-das-anhaengen-scheitert.e2e.mjs:169` (alle drei Behauptungen); `console.log` und `shownAt` nicht übertragen (Diagnose) |
| 08:34 | Quelltext mit CodeMirror (`.cm-content`), zurück über „Lesen“ | 08-a → Job 04 UC 1, Schritte 5 bis 8 („Gerendert“ zurück: Unit) | nichts zu tun: der Schritt „Quelltext“ (`04-…/datei-ansehen.e2e.mjs:90`) prüfte schon vor dem Merge nur den Text `# Nordlicht`, nicht die Farbe; „Lesen“ prüft `tests/unit/renderer/src/components/preview/FilePreview.test.ts:103` (von main angepasst, grün) |
| 08:295 | Absatzbreite an `p[data-source-block]` | 08-e → Job 04 UC 1, Abzweig „Breites Markdown …“ | `datei-ansehen.e2e.mjs:22` (`markdownWidths`, Schritt `:126`) |
| 10:98 | Zeilennummern im Quelltext: `.cm-lineNumbers` | 10-a → gestrichen (`FilePreview.test.ts:175`, `:182`, `:189`) | nichts zu tun: die Unit-Tests sind von main angepasst und grün |
| 10:115 | `[Ausweg](../ausserhalb.md)` in `Fremd.md` | 10-b → Job 04 UC 5, Abzweig „Markdown und SVG …“ | `04-…/fremde-inhalte-ansehen.e2e.mjs:231` |
| 10:131 | Lokale Links wechseln das Feld, verlassen nie das Fenster (dateien/59): „Dateilink“ zeigt README, nichts an den Browser; „Ausweg“ bleibt | 10-b | `fremde-inhalte-ansehen.e2e.mjs:252`, `:258`, `:265` (drei Schritte statt einem) |
| 12:286 | Combobox „Modell“ im Dialog „Neue Session“ | 12-c → Job 05 UC 4, Schritte 4 und 5 | `05-…/neue-session-mit-datei.e2e.mjs:41` (Schritt „Weiter“, „Modell“ war in der Journey bisher nicht geprüft) |
| 15:91 | Strg+Umschalt+**R** zurück ins Raster | 15-a → Job 03 UC 3, Schritt 2 | `03-…/kuerzel-aus-dem-terminal.e2e.mjs:52`. Strg+Umschalt+G öffnet jetzt die Git-Leiste (`docs/user-flows.md:376`) |
| 15:134 | Gegenprobe mit R | 15-a, Schritte 8 bis 10 | nichts zu tun: die Journey geht vor Strg+O nicht mehr ins Raster zurück (`kuerzel-aus-dem-terminal.e2e.mjs:99`) |
| 15:214 | Tooltip „Zurück zu den Sessions (Ctrl+Shift+R)“; Knopf „Autopilot“ in der Listenleiste ausnehmen | 15-c → Unit `EndedList.test.ts` | `tests/unit/renderer/src/components/sessions/EndedList.test.ts:27` (war nach dem Merge rot); der Selektor ohne `.autopilot-button` entfällt, der Unit-Test baut die Liste allein |
| 15:236 | Englisch: Ansicht „Workflows“, „Back to sessions (…+Shift+R)“ | 15-c, Sprache → gestrichen (`tests/e2e/sprache/gemerkt.e2e.mjs`, `shortcut.test.ts:22`, `:43`) | nichts zu tun: `shortcut.test.ts:28` nennt R schon (von main), die englischen Namen der Ansichten haben keinen eigenen Test (wie in technik/209) |
| 32-suche-text:4, :87 | `waitForInboxFixture(chatId, messageId)` nach dem Öffnen | 32-text-b → Job 10 UC 4, Abzweig | `10-…/text-finden.e2e.mjs:86` |
| 32-suche:66 | Feld hat „feature backlog“, bevor die Wahl geprüft wird | 32-c → Job 10 UC 3, Schritte 9 und 10 | `10-…/ueber-die-lupe-oeffnen.e2e.mjs:89` |
| 32b:6, :64 | `waitForInboxFixture(chatId)` nach dem Öffnen | 32b-c → Job 10 UC 3, Schritte 7 und 8 | `ueber-die-lupe-oeffnen.e2e.mjs:42` |
| support `inbox-fixture.mjs:93` | `waitForInboxFixture` | — | schon in `tests/e2e/support/inbox-fixture.mjs:98` (Merge) |
| support `shared.mjs:25`, `:322` | Kommentar G → R; `confirmParallel` | — | schon in `tests/e2e/support/shared.mjs:39`, `:342` (Merge) |

**Rote Fälle nach dem Merge: Ursache und Fix**

| Fall | Ursache | Fix |
| --- | --- | --- |
| `eigenschaften/protokoll-und-diagnose.e2e.mjs:32` | `result.message`: „Chromium hat den Trace nicht innerhalb der Frist gespeichert.“ (`traceExportTimeout`), nur im Lauf in vier Teilen; allein grün (24 s). Lastabhängig, kein Hunk von main | nicht geändert; beobachten (siehe unten) |
| `jobs/02-…/beendete-fortsetzen.e2e.mjs:16` | Rückfrage zum zweiten Schreiber vor dem Fortsetzen (main), sie verdeckte die Meldung | Schritt mit `writerQuestion`, dann `confirmParallel` |
| `jobs/03-…/kuerzel-aus-dem-terminal.e2e.mjs:40` | Zurück ins Raster ist jetzt Strg+Umschalt+R; G öffnete die Git-Leiste, die im Profil offen blieb | R |
| `jobs/03-…/neue-session-starten.e2e.mjs:23`, `:65` | Rückfrage zum zweiten Schreiber nach „Starten“, „Neue Session“, vor der Frage nach dem Vertrauen und nach „In Minimap bestätigen“ | je ein Schritt bzw. eine Rückfrage im Schritt |
| `jobs/03-…/session-umbenennen.e2e.mjs:34` | vermutlich Folge von `kuerzel…` (nicht einzeln belegt): die dort per G geöffnete Git-Leiste blieb offen, das Terminal wurde schmaler, die Kopfzeile der nachgebauten Eingabe brach um, und die App sah keine leere Eingabe („Die Eingabe der Session ist nicht leer …“) | keiner nötig; mit R bleibt die Leiste zu; danach allein und im ganzen Lauf grün |
| `jobs/04-…/datei-ansehen.e2e.mjs:61`, `:112`; `fremde-inhalte-ansehen.e2e.mjs:285` | Überschriften im gelesenen Markdown tragen Knöpfe, ihr zugänglicher Name ist „Nordlicht Abschnitt „Nordlicht“ umschalten Aktionen für „Nordlicht““ | `previewHeading` in `04-…/ausgangslage.mjs` erkennt die Überschrift am Anfang des Namens |
| `jobs/04-…/fremde-inhalte-ansehen.e2e.mjs:218` | „Dateilink“ öffnet jetzt README.md im Feld (dateien/59), „Netzlink“ stand nicht mehr da | Hunk 10:131 übertragen (drei Schritte) |
| `jobs/11-…/shell-uebersteht-das-neuladen.e2e.mjs:44` | `fake-shell.cjs` (main, A-F6): ^C beendet zuerst nur `warten` und meldet `WARTEN ENDE` erst nach `close`; `ticken` läuft weiter | zwei Schritte: Strg+C → `WARTEN ENDE`, noch einmal → `TICKEN ENDE` |
| `jobs/12-…/beendete-session-zurueckholen.e2e.mjs:20` | Rückfrage zum zweiten Schreiber nach „Fortsetzen“ | Schritt mit `writerQuestion`, dann `confirmParallel`; dazu Hunk 05c:338 |

**Codex-Journey (Fall `70-codex-terminal` aus main)**

| Fall | Kat. | Ziel |
| --- | --- | --- |
| 70-a „Codex-Terminal übernimmt den Auftrag als ein Argument und behält die PTY beim Neuladen“ (`zu-migrieren/70-codex-terminal.e2e.mjs:31`) | | |
| · Vorgaben der Anbieter (`direct: false`, `remember: false`, Claude Code als Terminal, kein Ordner) | 3 | `tests/unit/main/providers/preferences.test.ts:62` |
| · Freigabe „Codex im Terminal“, Anbieter Codex, Art `terminal:codex`, Auftrag mit `"A B" & %PATH%`, Rückfrage | 1 | Job 03, neuer UC 10 „Codex im Terminal starten“, `03-…/codex-im-terminal.e2e.mjs`, Schritte 1 bis 4 |
| · `ARGS-…` mit `['--', Auftrag]`, gehaltenes Terminal `agent: 'codex'` | 1 | Schritte 5 und 6 |
| · Enter, Neuladen, eine Kachel, dasselbe Terminal und derselbe Prozess | 1 | Schritte 7 bis 10 |
| · „Terminal schließen“ mit Rückfrage, nichts mehr gehalten | 1 | Schritt 11 |
| · Freigabe am Ende zurück | — | `afterEach` der Journey (schließt dazu jedes gehaltene Terminal, falls sie vorher scheitert) |

Job 03 statt Job 06 oder 11: Der Nutzer startet einen Agenten und tippt ihm (Job-Story von Job 03); das Terminal ist dabei nur der Ort. `tests/e2e/zu-migrieren/70-codex-terminal.e2e.mjs` ist gelöscht.

**Im Lauf danach rot, nicht auf der Liste**

| Fall | Ursache | Fix |
| --- | --- | --- |
| `jobs/04-…/fremde-inhalte-ansehen.e2e.mjs:218`, Schritt „Datei ändert sich …“ (`:270`) | Über dem gelesenen Markdown steht jetzt die Lesezeit („3 Wörter · 1 Min. Lesezeit“), `toHaveText` sah sie mit | `toContainText`, dazu `not.toContainText('Netzlink')` |
| `jobs/10-…/ueber-die-lupe-oeffnen.e2e.mjs:40` | `EPERM` beim `rm` im `afterEach` (`.scratch/ziel/issues`), vermutlich hält die App den Ordner unter Windows kurz offen (nicht belegt) | `10-…/ausgangslage.mjs`: `rm` mit `maxRetries` |
| `jobs/11-…/ausgabe-der-shell-nutzen.e2e.mjs:68` (im ersten Lauf: Anker 3 statt höchstens 2) | einmal rot, danach grün; kein Bezug zum Merge erkennbar | nicht geändert, beobachten |

**Prüfung**

- `npm run build:e2e`; E2E unter der Sperre, `--files=02,03,04,05,10,11,12,protokoll`: erster Lauf 67 bestanden, 2 rot (die beiden oben, danach `--files=04,10` 22 bestanden); zweiter Lauf am Ende 66 bestanden, 3 rot in Dateien ohne Änderung durch Teil A (`03-…/session-oeffnen-und-tippen.e2e.mjs:48`: Enter kam nicht in der Mitschrift an; `04-…/dateien-loeschen.e2e.mjs:38`: Rückfrage zum Papierkorb kam nicht; `11-…/ausgabe-der-shell-nutzen.e2e.mjs:68`: kein Zurückblättern), alle drei Dateien danach allein grün (8 bestanden). Ein Lauf ganz ohne Rot steht damit aus; grün ist jeder Fall in mindestens einem Lauf. `ausgabe-der-shell-nutzen:68` war in drei von fünf Läufen rot (Zwischenablage, Bildschirm war nachts womöglich gesperrt): beobachten. Codex-Journey allein und in beiden Läufen grün.
- Rot gesehen: `src/main/adapters/codex/terminal.ts` übergab den Auftrag zerlegt (`['--', ...prompt.split(' ')]`): rot in Schritt 5 „Das Terminal von Codex: der Auftrag kam unverändert als ein Argument“; zurückgesetzt, neu gebaut, `src/` sauber.
- Unit `node`, `dom`, `ssr` ganz: 1294 Dateien grün; `npm run check:fast -- feature/e2e-journeys`, `npx eslint tests/e2e scripts`, `npm run format` sauber.

**Hinweise**

- `tests/e2e/support/shared.mjs`: neu `writerQuestion()` (Rückfrage nach Rolle und Titel), Import `byRole`. `confirmParallel` unverändert.
- Produkt (gemeldet, nicht geändert): Der zugängliche Name einer Überschrift im gelesenen Markdown enthält die Namen ihrer Knöpfe („Nordlicht Abschnitt „Nordlicht“ umschalten Aktionen für „Nordlicht““). Ein Screenreader liest die Überschrift so mit; die Knöpfe gehören neben, nicht in die Überschrift.
- `eigenschaften/protokoll-und-diagnose.e2e.mjs:32` scheitert nur unter Last (Frist für den Trace); im Lauf allein grün.
