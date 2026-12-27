---
stage: build
---

# 68: Fehlt `claude` auf dem Rechner, hält das den Kern nicht

**What to build:** Findet der Kern aus `minimap serve` `claude` auf dem Rechner wirklich nicht, gilt das als keine laufende Session: `minimap stop`, das erste Strg+C und das geschlossene Terminal beenden ihn, wenn sonst nichts läuft. Scheitert die Abfrage der Sessions aus einem anderen Grund, hält er weiter, und der Nutzer sieht, woran es liegt.

**Type:** task

**Blocked by:** 33

**Status:** ready-for-agent

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 2 · Entscheidungen 263, 292, 294

**Anforderungen:** A25

Meilenstein M2. Kein Ticket wartet darauf, auch nicht der Test der Hypothese (workflow-board/68).

Stand `pr-369/agenten-zugriff-33` (`404fecac9`), aus dem Code gelesen; gemessen ist nur, was so gekennzeichnet ist:

- **Abfrage:** `src/main/sessions/activity.ts` fragt `claude agents --json` laufend ab. Nach fünf Fehlern am Stück gilt der letzte Stand nicht mehr. Die Art des Fehlers geht dabei verloren: `known()` und `lost()` sagen nur, dass der Stand fehlt.
- **Entscheidung:** `sessionsRun` in `src/main/quit/held.ts` macht daraus `not-checked`, wenn eine Umgebung offen ist und der Stand verloren ging oder eine ihrer Sessions ohne Status bleibt. Ein fehlendes `claude` hält den Kern so in jedem Ordner mit alten Sessions. Scheitert schon das Lesen der Sessions, gilt ebenfalls `not-checked`.
- **„Fehlt wirklich“ gibt es schon:** `claudeMissing()` am Port `HostPlatform` (`src/main/ports/host-platform.ts`) sucht jedes Mal neu und antwortet bei jedem Zweifel `false`, auch wenn die Suche selbst scheitert. Das Löschen einer Sandbox nutzt es zusammen mit `claudeChosen()` (`listingsOf` in `src/main/app/sandbox-deletion-parts.ts`): Ein vom Nutzer gewähltes Programm kann überall liegen, dann sagt die Suche nichts.
- **Der Fehler allein taugt nicht als Zeichen für „fehlt“:** `not-started` heißt „kein Prozess gestartet“, auch bei fehlendem Recht oder vollem Speicher. Fehlt `claude` unter macOS und Linux, kommt meist nur Exitcode 127 der Login-Shell. Eine Meldung wird nie nach ihrem Text gedeutet; die Zeitgrenze braucht darum unter macOS und Linux eine eigene Art des Fehlers, heute ist sie nur ein `Error` mit Text (`src/main/adapters/platform/unix.ts`).
- **Lücke unter Linux** (gemessen mit bash 5.2): Eine Datei `claude` ohne Ausführungsrecht nennt die Suche, sie gilt also nicht als fehlend. Einen Link `claude` ohne Ziel nennt sie nicht, er gälte als fehlend; sein Start endet mit 127. Ebenso ein `claude` in einem Ordner im PATH, den der Nutzer nicht einsehen darf. zsh ist nicht gemessen. Windows sieht alle drei (`claudeAbsent` in `win32-launch.ts`).
- **Ein Fehler von Claude kommt oft gar nicht an:** In `aggregateSessionProviders` (`src/main/app/aggregate-sessions.ts`) antworten `listAgents` und `listSessions` mit Erfolg, sobald ein weiterer Anbieter antwortet. Gemini ist immer angemeldet, und `listGeminiAgents` antwortet auch ohne sein Programm mit einer leeren Liste. Scheitert nur Claude, gelten seine Sessions als beendet, oder die alten fehlen ganz in der Liste; beides ließe den Kern enden. Was `readAgents` nicht lesen kann, landet nur als Zahl im Protokoll (`onUnreadable`).

Solange der letzte Stand gilt, zählt er. Gilt er nicht mehr oder gab es nie einen, entscheidet die Tabelle, sofern eine Umgebung offen ist und sonst nichts den Kern hält. **Ausnahme:** Kennt Minimap in den offenen Ordnern keine Session und hat `claude agents` nie geantwortet, hält eine gescheiterte oder abgelehnte Abfrage in keiner Zeile. „Keine Session“ gilt nur, wenn die Liste der Sessions gelesen wurde; die Antwort eines anderen Anbieters ist keine von `claude agents`.

Stand, Ausnahme und Ursache gelten je Konto von Claude: Antwortet ein Konto und ein anderes nicht, zählt das zweite als gescheitert, mit seiner Ursache. Heute gibt `merged` in `src/main/app/account-sessions.ts` nur den Namen des Kontos weiter, nicht die Art des Fehlers.

| Zeile | Fall | Hält den Kern | Was der Nutzer liest |
| --- | --- | --- | --- |
| 1 | `not-started`, oder Exitcode 126 oder 127 unter macOS und Linux: Datei ohne Ausführungsrecht, Link ohne Ziel, kaputte `claude.cmd`, nicht einsehbarer Ordner im PATH, gewähltes Programm fehlt | ja | Claude Code startet nicht |
| 2 | Die Abfrage überschreitet ihre Zeitgrenze | ja | Claude Code antwortet nicht |
| 3 | Jeder andere Exitcode ungleich 0, kein JSON, keine Liste; ein einzelner Eintrag nicht lesbar (das gilt sofort und als Antwort, die Ausnahme greift also nicht) | ja | Antwort von Claude Code nicht lesbar |
| 4 | Alles Übrige: Das Lesen der Sessions scheitert, der Startdienst lehnt die Abfrage ab (etwa `flag-locked`, `program-incompatible`), der Prozess endet ohne Exitcode | ja | Sessions nicht feststellbar |
| 5 | `claude` fehlt sicher, kein eigenes Programm gewählt | nein | nichts, der Kern endet |
| 6 | Claude Code ist in Minimap ausgeschaltet, die Abfrage scheitert | nein, wie heute | nichts, der Kern endet |

Rangfolge: Zeile 5 und 6 gehen den Zeilen 1 bis 3 und einer abgelehnten oder abgebrochenen Abfrage vor; scheitert das Lesen der Sessions, hält Zeile 4 auch ohne `claude`. Scheitert dabei nur der Teil von Claude, während Claude Code ausgeschaltet ist, gilt Zeile 6. Unter den Zeilen 1 bis 4 gilt die oberste, die zutrifft, auch wenn mehrere Konten verschieden scheitern. Scheitert die Suche nach `claude`, fehlt es nicht sicher; die Ursache nennt dann die Abfrage, nicht die Suche.

## Abnahmekriterien

- [x] Fehlt `claude` sicher und hat der Nutzer kein eigenes Programm gewählt (Zeile 5), hält der unbekannte Status der Sessions von Claude den Kern nicht, auch nicht mit alten Sessions im Ordner oder nach einem früher bekannten Stand. `minimap stop` und das erste Strg+C beenden ihn, nach dem geschlossenen Terminal endet er von selbst.
  - Prüfung: critical · Test an `held.ts` mit den echten Sessions und `claudeMissing` aus dem Fake: nie bekannt mit alter Session, verloren, je Weg des Endes; E2E mit fehlendem `claude` und einem Ordner mit alter Session · manual
  - Beleg: test · tests/unit/main/quit/held-without-claude.test.ts, tests/unit/main/app/serve-core.claude.test.ts, tests/unit/main/app/not-checked-cause.test.ts, tests/e2e/eigenschaften/sessions-ohne-fenster.e2e.mjs; je Kriterium beurteilt im Review `m2-claude-fehlt.md`; CI-Läufe 51900092161 und 51900121887 grün · 546abeec3
- [x] „Fehlt“ kommt allein aus einer frischen Suche in dem Moment, in dem der Kern enden soll, nie aus einem gemerkten Ergebnis, einem Exitcode oder dem Text einer Meldung. Findet sie `claude` an einem anderen Ort, gilt es nicht als fehlend.
  - Prüfung: critical · Test: gemerktes Fehlen und danach installiert; Exitcode 127 und `not-started`, während die Suche etwas findet; jeweils `not-checked` · manual
  - Beleg: test · tests/unit/main/quit/held-without-claude.test.ts, tests/unit/main/app/serve-core.claude.test.ts, tests/unit/main/app/not-checked-cause.test.ts, tests/e2e/eigenschaften/sessions-ohne-fenster.e2e.mjs; je Kriterium beurteilt im Review `m2-claude-fehlt.md`; CI-Läufe 51900092161 und 51900121887 grün · 546abeec3
- [ ] In den Zeilen 1 bis 4 hält der Kern mit `not-checked` und genau der Ursache der Zeile, nach der Rangfolge; ein nicht lesbarer Eintrag hält, bis eine Antwort wieder ganz lesbar ist. Kennt Minimap in den offenen Ordnern keine Session und hat `claude agents` nie geantwortet, hält eine gescheiterte oder abgelehnte Abfrage nicht.
  - Prüfung: critical · Test je Fall der Tabelle an `activity.ts` und `held.ts`, dazu: jede Art der gescheiterten und die abgelehnte Abfrage mit alter Session, nach verlorenem Stand und ohne beides; ein lesbarer ruhender und ein unlesbarer Eintrag; Suche scheitert mit 127 und mit Zeitgrenze; Lesen der Sessions scheitert mit und ohne `claude`; zwei Konten mit verschiedenen Fehlern; ein Konto antwortet, das andere nie, mit einer alten Session des zweiten. Datei ohne Recht, Link ohne Ziel und nicht einsehbarer Ordner mit echter bash unter Linux und zsh unter macOS (`*.platform.test.ts`) · manual
- [x] `minimap stop` und das erste Strg+C nennen die Ursache neben `not-checked`, aus einer geschlossenen Menge mit den vier Einträgen der Tabelle, in beiden Sprachen. Der Exitcode bleibt. Kein Pfad, keine Ausgabe von `claude` und kein Name eines Kontos steht darin. Sind nur Programme oder Ungespeichertes ungeklärt, bleibt es bei `not-checked` ohne Ursache.
  - Prüfung: critical · Test je Ursache an beiden Wegen: Grund, Wortlaut, Exitcode; dazu `not-checked` ohne Ursache · manual
  - Beleg: test · tests/unit/main/quit/held-without-claude.test.ts, tests/unit/main/app/serve-core.claude.test.ts, tests/unit/main/app/not-checked-cause.test.ts, tests/e2e/eigenschaften/sessions-ohne-fenster.e2e.mjs; je Kriterium beurteilt im Review `m2-claude-fehlt.md`; CI-Läufe 51900092161 und 51900121887 grün · 546abeec3
- [x] Ein Fehler von Claude geht nicht verloren, weil ein anderer Anbieter antwortet, weder in `listAgents` noch in `listSessions` noch bei unlesbaren Einträgen: Er wird neben dem Ergebnis gemeldet, die Sessions der anderen bleiben sichtbar. Der Kern hält dann nach der Tabelle, also nicht, wenn die Liste der Sessions gelesen ist, keine enthält und `claude agents` nie geantwortet hat. Der Teil „neben dem Ergebnis gemeldet“ entfällt, sobald [33](33-ein-kern-je-profil.md) ihn baut; dann genügt der Verweis auf dessen Test.
  - Prüfung: critical · Test an `aggregate-sessions.ts` zusammen mit den echten Sessions und `held.ts`: je Liste scheitert Claude, Gemini antwortet leer und mit einer Session; scheitert `listSessions`, hält der Kern auch ohne gelistete Session; der bestehende Test, dass Gemini ohne Claude weiter gelistet wird, bleibt grün · manual
  - Beleg: test · tests/unit/main/quit/held-without-claude.test.ts, tests/unit/main/app/serve-core.claude.test.ts, tests/unit/main/app/not-checked-cause.test.ts, tests/e2e/eigenschaften/sessions-ohne-fenster.e2e.mjs; je Kriterium beurteilt im Review `m2-claude-fehlt.md`; CI-Läufe 51900092161 und 51900121887 grün · 546abeec3
- [x] Ein bekannter Stand geht vor. Verschwindet `claude`, etwa während eines Updates, während der letzte Stand noch gilt und eine laufende Session nennt, hält diese den Kern mit `session-running`; ist `claude` vorher wieder da, zählt die nächste Antwort, ohne Neustart. Ist Claude Code ausgeschaltet (Zeile 6), auch neben eingeschaltetem Gemini, hält nur eine Session, die der Kern als laufend kennt.
  - Prüfung: critical · Test mit falscher Uhr: laufende Session, `claude` fehlt für weniger und für mehr als fünf Abfragen, danach wieder da; alle Anbieter aus; nur Claude aus, ohne und mit laufender Session in einem Terminal der App; Claude aus und seine Liste der Sessions scheitert · manual
  - Beleg: test · tests/unit/main/quit/held-without-claude.test.ts, tests/unit/main/app/serve-core.claude.test.ts, tests/unit/main/app/not-checked-cause.test.ts, tests/e2e/eigenschaften/sessions-ohne-fenster.e2e.mjs; je Kriterium beurteilt im Review `m2-claude-fehlt.md`; CI-Läufe 51900092161 und 51900121887 grün · 546abeec3
- [x] Läuft außer den Sessions von Claude etwas, hält es den Kern auch ohne `claude`: ein Programm in einem Terminal, ein nativer Lauf, eine Session von Gemini, Arbeit einer Erweiterung, Ungespeichertes, ein offenes Fenster. Die App mit Fenster fragt beim Beenden wie bisher.
  - Prüfung: critical · Test je Grund mit fehlendem `claude`; die bestehenden Tests zu `held.ts`, `serve-core` und `quit` laufen durch · manual
  - Beleg: test · tests/unit/main/quit/held-without-claude.test.ts, tests/unit/main/app/serve-core.claude.test.ts, tests/unit/main/app/not-checked-cause.test.ts, tests/e2e/eigenschaften/sessions-ohne-fenster.e2e.mjs; je Kriterium beurteilt im Review `m2-claude-fehlt.md`; CI-Läufe 51900092161 und 51900121887 grün · 546abeec3
- [x] Die Suche läuft nur, wenn sonst nichts den Kern hält und der Status von Claude unbekannt ist, nie zweimal zugleich. Während der Kern nach dem geschlossenen Terminal wartet, startet er dafür nicht jede Sekunde eine Login-Shell. Endet er, weil `claude` fehlt, steht das einmal im Protokoll, ohne Pfad.
  - Prüfung: standard · Test mit gezählten Aufrufen von `claudeMissing` über eine Minute mit falscher Uhr; Test des Eintrags · manual
  - Beleg: test · tests/unit/main/quit/held-without-claude.test.ts, tests/unit/main/app/serve-core.claude.test.ts, tests/unit/main/app/not-checked-cause.test.ts, tests/e2e/eigenschaften/sessions-ohne-fenster.e2e.mjs; je Kriterium beurteilt im Review `m2-claude-fehlt.md`; CI-Läufe 51900092161 und 51900121887 grün · 546abeec3
- [x] ADR `0059-kern-ohne-fenster-mit-lokaler-tuer` sagt, wann ein fehlendes `claude` als keine laufende Session gilt (E292), dass jeder Zweifel den Kern hält, und nennt die Ausnahme ohne bekannte Session.
  - Prüfung: review · Nachtrag im Diff · manual
  - Beleg: test · tests/unit/main/quit/held-without-claude.test.ts, tests/unit/main/app/serve-core.claude.test.ts, tests/unit/main/app/not-checked-cause.test.ts, tests/e2e/eigenschaften/sessions-ohne-fenster.e2e.mjs; je Kriterium beurteilt im Review `m2-claude-fehlt.md`; CI-Läufe 51900092161 und 51900121887 grün · 546abeec3

## Comments

- 2026-12-25: Angelegt nach der Entscheidung des Nutzers (`claude-fehlt-haelt`, E292). Blockiert von 33, weil dessen `held.ts` hier geändert wird; kein Kriterium von 33 ändert sich.
- 2026-12-25 (zuerst von der Leitung festgelegt, dann vom Nutzer bestätigt: `claude-nie-geantwortet`, „Empfehlung angenommen“ im Leitstand, E294): Kennt Minimap in dem Ordner keine Session und hat `claude agents` nie geantwortet, hält den Kern nichts, wie in 33 gebaut (KERN33-12). Das schränkt den Wortlaut von E292 ein; die Frage an den Nutzer setzte alte Sessions voraus. Ebenso festgelegt: die Rangfolge der Ursachen und die allgemeine Ursache „Sessions nicht feststellbar“.
- 2026-12-25 (Folgerungen des Autors, nicht eigens gefragt):
  - Als „wirklich nicht gefunden“ gilt derselbe Maßstab wie beim Löschen einer Sandbox (ADR `0048`): Jeder Zweifel und jedes selbst gewählte Programm halten.
  - Fehlt `claude` länger, als der letzte Stand gilt, endet der Kern nach E292 auch dann, wenn vorher eine Session im Hintergrund lief. Ob sie noch läuft, weiß dann niemand; von „deinstalliert“ ist das nicht zu unterscheiden.
  - Schon ein nicht lesbarer Eintrag einer sonst gelungenen Antwort hält den Kern; E292 spricht nur vom Scheitern der Abfrage. Vorbild ist auch hier das Löschen einer Sandbox. Folge: `readAgents` zählt jeden Eintrag ohne volle Session-ID als nicht lesbar. Liefert eine Fassung von Claude Code dauerhaft so einen, endet der Kern nach geschlossenem Terminal nie von selbst, und `minimap stop` lehnt immer ab; es bleibt das zweite Strg+C, solange das Terminal offen ist. Ob das vorkommt, ist nicht geprüft.
  - Scheitert das Lesen der Sessions, hält der Kern auch ohne `claude`: Dann ist offen, was läuft, nicht nur bei Claude.
- 2026-12-25 (Hinweis für den Bau): Dass ein Fehler von Claude hinter der Antwort von Gemini verschwindet, hat das Review am Code von 33 nachgestellt (M2-19); 33 behebt es. Vor dem Bau nachsehen, was davon hier noch fehlt.
- 2026-12-25 (Bau, Umkehr gegenüber 33): 33 ließ nicht lesbare Einträge von `claude agents` den Kern nicht halten. Hier halten sie ihn (Zeile 3), je Konto, bis eine Antwort wieder ganz lesbar ist. Der Kommentar in 33 bleibt stehen.
- 2026-12-25 (Bau, Auslegungen):
  - Neue Arten des Fehlers `timed-out` und `answer-unreadable`, nur für `claude agents`. Ein Start, der seine Zeitgrenze überschreitet, bleibt `unexpected`: Daran hängt, dass er als unklar gilt und seine Belegung behält.
  - Die Lücke unter Linux ist in `claudeMissing()` geschlossen (`claudeNowhere`): Nennt die Shell nichts, sieht Minimap in jedem Ordner ihres PATH selbst nach. Das macht auch das Löschen einer Sandbox strenger.
  - Bei `minimap stop` und Strg+C sucht der Kern auch dann nach `claude`, wenn daneben ein Programm, Ungespeichertes oder die Liste der Sessions ungeklärt ist: Sonst stünde bei fehlendem `claude` „Claude Code startet nicht“ statt der Ursache nach der Rangfolge. Beim Warten nach dem geschlossenen Terminal sucht er in diesen Fällen nicht.
  - Das Beenden wartet höchstens 10 s auf die Suche, dann hält der Kern; `minimap stop` wartet selbst nur 30 s. Beim Warten sucht der Kern höchstens alle 30 s.
  - Ein nicht lesbarer Eintrag und ein seitdem sicher fehlendes `claude`: Solange der letzte Stand gilt, zählt er, und der Kern hält (etwa während eines Updates; dahinter kann eine laufende Session stehen). Danach geht Zeile 5 vor.
  - Fällt Claude in der Liste der Sessions aus, stehen seine Konten jetzt auch neben Gemini unter `unreadAccounts`; mit mehreren Konten nennt die Session-Liste sie.
- 2026-12-26, Haken nach „frei“ des Reviews (`546abeec3`, CI-Läufe 51900092161 und 51900121887 grün, nur Linux). Offen: Kriterium 3, die Fälle mit zsh unter macOS liefen noch nicht.
