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

### Teil B: Jobs 06, 07, 08 und Autopilot (14. Dezember 2026)

Branch `feature/e2e-journeys-222b`. Nur Jobs 06, 07, 08, ein Unit-Test und `tests/e2e/support/shared.mjs`.

**Rote Fälle nach dem Merge**

| Fall | Ursache | Fix |
| --- | --- | --- |
| `06-…/session-daneben-oeffnen.e2e.mjs:86`, Schritt 7 | Im halb so breiten Feld einer Markdown-Datei blendet main „Daneben“ aus und bietet es im Menü des Feldes an (`FilePreviewBar.vue`, `@container (width < 600px)`, dateien/38). | „Daneben“ an der Shell im aktiven Feld; `job.md` Schritt 7. |
| `07-…/feature-anlegen.e2e.mjs:17` | Rückfrage zu parallelen Schreibern: Nordlicht hat eine laufende Terminal-Session im Ordner. Vor dem ersten Versuch und vor dem Start im Terminal fragt der Hauptprozess je einmal. | Schritt 3 prüft die Rückfrage (Text, Terminal-Session, Fokus auf dem Abbruch), neuer Schritt 4 „Einmal parallel starten“ zweimal. |
| `07-…/session-am-ticket-starten.e2e.mjs:36` | dieselbe Rückfrage (Start ohne Terminal, einmal). | Schritt 4 erwartet die Rückfrage, neuer Schritt 5 „Einmal parallel starten“. |
| `07-…/ticket-anlegen.e2e.mjs:36` | dieselbe Rückfrage (Start ohne Terminal, einmal). | Schritt 3 erwartet die Rückfrage, neuer Schritt 4. |
| `07-…/ticket-anlegen.e2e.mjs:78` | dieselbe Rückfrage, zweimal (vor dem ersten Versuch und vor dem Start im Terminal); darum kam das Vertrauen nie. | Schritt 2 bestätigt zweimal. |
| `08-…/worktree-zusammenfuehren.e2e.mjs:38` | Die Wahl des Ordners („Trotzdem hier starten“) gilt nicht als Zustimmung; zweimal Rückfrage. | Schritt 6 erwartet die Rückfrage, neuer Schritt 7 bestätigt zweimal. |
| `08-…/tickets-im-worktree.e2e.mjs:70`, Schritt 9 | Die Kopie zeigt main jetzt gerendert (`markdown-view`, Kriterien als Kästchen ohne Namen) statt als Text mit `[x] a`. | Schritt 9 prüft die Kästchen: a angehakt, b offen. |

**Hunks von main**

| Hunk (Datei:Zeile in main) | Ziel |
| --- | --- |
| 04b:18 Import `confirmParallel` | `support/shared.mjs:330` (aus main), dazu `writerQuestion()` `:327` mit Rolle und Namen |
| 04b:52 „Anlegen + Feature klären“: Rückfrage mit Text, „Terminal-Session“, Fokus auf Abbrechen, „Einmal parallel starten“, zweite Rückfrage nach dem Terminal | `07-…/feature-anlegen.e2e.mjs:30` (Schritt 3) und `:39` (Schritt 4) |
| 04b:114 „Neues Ticket“ Vier: zwei Rückfragen | `07-…/ticket-anlegen.e2e.mjs:93` (Abzweig, Schritt 2) |
| 04b:141 „In Minimap bestätigen“ nach abgelehntem Vertrauen: Rückfrage | nicht übertragen, weil der Abzweig das Vertrauen gleich mit „j“ beantwortet und keinen zweiten Start macht; der abgelehnte Start ist nach unten gegangen (212: `renderer/src/stores/new-session.test.ts:47`). Die Rückfrage selbst prüfen die Journeys oben. |
| 04c:18 Import | wie 04b:18 |
| 04c:77 „Anlegen + Ticket bearbeiten“ Direkt: Rückfrage | `07-…/ticket-anlegen.e2e.mjs:50` (Schritt 3) und `:57` (Schritt 4) |
| 04c:196 `select` → Combobox „Modell“ | nichts zu tun, weil 04c-b nach unten ging (212: `NewSessionCard.test.ts:158`, `:170`); das Modell im Dialog prüft `NewSessionDialog.test.ts:160` als „Modell Standard“ |
| 04c:303 Kommentar Strg+Umschalt+G → R | `support/shared.mjs:27` trägt schon R; Kommentar in der Journey (`session-am-ticket-starten.e2e.mjs`) nennt keine Taste: nichts zu tun |
| 04c:311 „Trotzdem neue starten“: zwei Rückfragen | nichts zu tun, weil der Fall gestrichen ist (212: `renderer/src/stores/workflow-board.test.ts:398`, `new-session.test.ts:47`); die Rückfrage prüft Job 07 UC 2, 3, 6 |
| 14b:11 Import `pause` entfernt, 14b:58 und 14b:89 `edgeTrace`, „IR16“-Ausgabe, `duration` | nicht übertragen: Diagnose |
| 14b:180 „Neue Session“ → „Neue Terminal-Session“ im leeren Feld | nichts zu tun, weil 14b-b nach unten ging; `components/frame/EmptyPane.test.ts:29` nennt schon „Neue Terminal-Session“ |
| 14b:203 Zone `outer-right` sichtbar, in den Helfer gezogen; 14b:262 `fields` 3 statt Zone `outer-bottom` | nichts zu tun, weil 14b-d nach unten ging (211: `frame/layout.test.ts:282`, `EdgeDropZones.test.ts:230`, `drag.new.test.ts:139`) |
| 14b:253 abgebrochene Geste (Esc) ändert weder Teilung noch aktives Feld | nach unten: neu `tests/unit/renderer/src/stores/drag.cancel.test.ts:19` (`dragend` ohne `drop` über `fileDragEnded`); rot, wenn `fileDragEnded` die Randzone nicht freigibt (`view.hover(undefined)` auskommentiert) |
| 14d:92 Kommentar Strg+Umschalt+G → R | nichts zu tun: `anordnung-behalten.e2e.mjs` nennt keine Taste, `support/shared.mjs:27` schon R |
| 14d:103 Knöpfe der Listenleiste: „Autopilot“ vor „Beendet“ | nichts zu tun: Die Journey zählt die Knöpfe nicht (14d-a „Alle Sessions“ ging nach unten); Reihenfolge `components/sessions/OverviewTop.test.ts:7` |
| 23:15 Import | wie 04b:18 |
| 23:245 „Trotzdem hier starten“: Ordnerwahl ist keine Zustimmung, zwei Rückfragen | `08-…/worktree-zusammenfuehren.e2e.mjs:70` (Schritt 6) und `:77` (Schritt 7) |
| 31:21 Import, 31:229 `new-session-here` im Feld: zwei Rückfragen | nichts zu tun, weil 31-a „neue Session im Feld“ gestrichen ist (211: `EmptyPane.test.ts:63`); die Rückfrage des Hauptprozesses prüfen Job 07 und 08, ihre Bindung an Fenster und Frage `main/ipc/routes/confirm-writer.test.ts:6` |
| `support/shared.mjs` Kommentar G → R, `confirmParallel` | lag schon in `tests/e2e/support/shared.mjs`; `confirmParallel` sucht die Rückfrage jetzt über `writerQuestion()` |
| `support/inbox-fixture.mjs` `waitForInboxFixture` | nicht Teil B (Jobs 09, 10) |

**Autopilot: `tests/e2e/zu-migrieren/30-`, `31-`, `32-autopilot-*`** (Kategorien wie in 211 bis 213: 1 Schritt einer Journey, 2 nach unten neu, 3 gestrichen, ein bestehender Test prüft es). Neuer Use Case 9 „Tickets ohne Klick starten lassen“ in `jobs/07-backlog-steuern/job.md`, Datei `tickets-ohne-klick-starten.e2e.mjs`; Hilfen `useAutopilot`, `autopilotOn`, `autopilotSavedOn`, `autopilotRuns` in `ausgangslage.mjs`. Die drei Dateien sind gelöscht.

| Fall | Datei:Zeile | Kat. | Ziel |
| --- | --- | --- | --- |
| 30-a „startet ein Ticket ohne Klick im neuen Worktree und schreibt stage und sessions: nur in dessen Kopie“ | 30:120 | 1 | UC 9 J1, Schritt 5 (Kopie, Hauptordner) und 8 (Kachel mit Worktree); Auslöser ist jetzt „Einschalten“ statt `host.autopilot.start`. Regel: `tests/unit/main/autopilot/start-ticket.test.ts:62` |
| 30-b „automatisch gestartete Session im Raster: die Herkunft trägt „automatisch““ | 30:144 | 1 | UC 9 J1, Schritt 8; Wort im Kopf: `components/sessions/SessionHeader.test.ts:154` |
| 30-c, 30-d „Arbeitskopie bleibt bis zum Ende belegt, danach ein Start mit gleicher / frischer ID“ | 30:199 | 3 | kein Auslöser durch den Nutzer (nur `host.autopilot.start`); `tests/unit/main/git/native-folders.test.ts:94`, `tests/unit/main/autopilot/background-writer.test.ts:11`, `:59`, `start-access.test.ts:42` |
| 30-e „startet mit frischer ID in der anderen Kopie, während der Vorgänger weiterläuft“ | 30:209 | 3 | `tests/unit/main/app/checkout-restart.test.ts:52`, `tests/unit/main/app/autopilot-folders.test.ts:30` |
| 30-f „schützt die verknüpfte Session auch in der anderen Kopie …“ | 30:220 | 3 | `tests/unit/main/autopilot/ticket-assignment.test.ts:34`, `:47` |
| 31-a „holt beim Öffnen das Ticket aus „Bereit“ ohne Klick und startet es im neuen Worktree“ | 31:93 | 1 | UC 9 Abzweig „Ist der Autopilot an, holt schon das Öffnen der Umgebung das Ticket …“, Schritte 1 bis 4; Regeln `watcher-runs.test.ts:7`, `:112` |
| 32-a „schaltet im Dialog ein, zeigt das Ticket in Arbeit und schaltet wieder aus“ | 32:95 | 1 | UC 9 J1, Schritte 1 bis 4, 6, 7; Zustandswort und Fuß: `components/autopilot/AutopilotButton.test.ts:41`, `renderer/src/autopilot/autopilot-dialog.test.ts:5`, `:13` |

Entscheidung: Die Fälle aus 30 lösten den Start über den Treiber aus, ohne Nutzer. Was davon eine Grenze überquert und vom Nutzer kommt, ist jetzt „Einschalten“ (J1) oder das Öffnen der Umgebung (Abzweig); die Belegung der Arbeitskopie prüfen die Unit-Tests oben. Beide Journeys starten dieselbe Session im selben Worktree; `useAutopilot(startPage)` schließt darum vor jeder Journey das Fenster der Umgebung (wie `startPage()` in 30, integrationsreview/10) und schaltet den Autopilot danach über die App aus.

**Rot sehen** (ein `build:e2e` mit beiden Rücknahmen, danach `git checkout -- src`, `git status src` leer, neu gebaut):

| Journey | zurückgenommen | scheitert an |
| --- | --- | --- |
| UC 9 J1 „Eingeschaltet holt der Autopilot „Zwei“ …“ | `renderer/src/stores/autopilot.ts`: `api.autopilot.saveConfig(next)` auskommentiert | Schritt 3 „„Einschalten““ |
| UC 9 Abzweig „Ist der Autopilot an, …“ | `main/autopilot/runs-store.ts`: `update` schreibt keine Läufe | Schritt 4 „Der Verlauf hält den Lauf als „läuft“ fest“ |
| Unit `stores/drag.cancel.test.ts` | `fileDragEnded` ohne `view.hover(undefined)` | `expected { pane: 'root', edge: 'right' } to be undefined` |

**Läufe (14. Dezember 2026, Windows, über die Sperre):**

- `--files=06,07,08` mit den Fixes: 31 bestanden, 2 gescheitert (06:86 noch mit altem Stand des Schritts, Autopilot J1 mit „Ausschalten“ vor dem fertigen Start); beides nachgezogen.
- `--files=jobs/06-nebeneinander-arbeiten/session-daneben,jobs/07-backlog-steuern/tickets-ohne`: 4 bestanden.
- Abschluss `--files=06,07,08` nach dem Zurücksetzen von `src/` und neuem `build:e2e`: 33 bestanden, 0 übersprungen, 0 gescheitert, 5,3 min.
- Dazu `npm run check:fast` (grün), `npx eslint tests/e2e scripts` (ohne Befund), `npx vitest run tests/unit/renderer/src/stores/drag.cancel.test.ts` (grün), `npm run format` (keine Änderung).

**Commits:** e9e82854a (Rückfrage in Jobs 07, 08, `shared.mjs`, Kästchen in 08; enthält versehentlich auch das Löschen von `zu-migrieren/30` bis `32`), 14d1cca3a (Unit-Test Esc), 6da09462a (Job 06), c6d6a594c (Autopilot UC 9), dazu dieser Eintrag.

**Für den Abschluss (nicht Teil B):** Job 07 hat zwei Journeys mehr; `zu-migrieren/30` bis `32` (sieben Fälle) sind weg. `minimumPassed.fake` und `tests/e2e/timings.json` zieht nach, wer die Zahl für alle Teile setzt.

**Befunde zum Produkt:** Ein Start aus dem Board oder der Ansicht eines Worktrees fragt zweimal nach parallelen Schreibern, wenn `claude --bg` nach dem ersten Versuch einen Start im Terminal verlangt (vor dem Versuch und vor dem Terminal). Main erwartet das in seinen Specs (Kommentar „Die CLI fordert nach dem ersten Versuch einen weiteren Start mit Terminal“); für den Nutzer ist es eine Frage zu viel für eine Handlung. Kein Fehler, der eine Journey bricht; zur Prüfung.

**Geändert unter `tests/e2e/support/`:** `shared.mjs`: neu `writerQuestion()` (Rolle `alertdialog`, Name „Ein anderer Auftrag kann diese Dateien ändern“); `confirmParallel()` sucht darin, sonst wie aus main.
