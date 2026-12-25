# 68: Fehlt `claude` auf dem Rechner, hält das den Kern nicht

**What to build:** Findet der Kern aus `minimap serve` `claude` auf dem Rechner wirklich nicht, gilt das als keine laufende Session: `minimap stop`, das erste Strg+C und das geschlossene Terminal beenden ihn, wenn sonst nichts läuft. Scheitert die Abfrage der Sessions aus einem anderen Grund, hält er weiter, und der Nutzer sieht, woran es liegt.

**Type:** task

**Blocked by:** 33

**Status:** ready-for-agent

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 2 · Entscheidungen 263, 292

**Anforderungen:** A25

Meilenstein M2. Kein Ticket wartet darauf, auch nicht der Test der Hypothese (workflow-board/68).

Stand `pr-369/agenten-zugriff-33` (`404fecac9`), aus dem Code gelesen; gemessen ist nur, was so gekennzeichnet ist:

- **Abfrage:** `src/main/sessions/activity.ts` fragt `claude agents --json` laufend ab. Nach fünf Fehlern am Stück gilt der letzte Stand nicht mehr. Die Art des Fehlers geht dabei verloren: `known()` und `lost()` sagen nur, dass der Stand fehlt.
- **Entscheidung:** `sessionsRun` in `src/main/quit/held.ts` macht daraus `not-checked`, wenn eine Umgebung offen ist und der Stand verloren ging oder eine ihrer Sessions ohne Status bleibt. Ein fehlendes `claude` hält den Kern so in jedem Ordner mit alten Sessions.
- **„Fehlt wirklich“ gibt es schon:** `claudeMissing()` am Port `HostPlatform` (`src/main/ports/host-platform.ts`) sucht jedes Mal neu und antwortet bei jedem Zweifel `false`. Das Löschen einer Sandbox nutzt es zusammen mit `claudeChosen()` (`listingsOf` in `src/main/app/sandbox-deletion-parts.ts`): Ein vom Nutzer gewähltes Programm kann überall liegen, dann sagt die Suche nichts.
- **Der Fehler allein taugt nicht als Zeichen:** `not-started` heißt „kein Prozess gestartet“, auch bei fehlendem Recht oder vollem Speicher. Fehlt `claude` unter macOS und Linux, kommt meist nur Exitcode 127 der Login-Shell. Eine Meldung wird nie nach ihrem Text gedeutet.
- **Lücke unter Linux** (gemessen mit bash 5.2): Eine Datei `claude` ohne Ausführungsrecht nennt die Suche, sie gilt also nicht als fehlend. Einen Link `claude` ohne Ziel nennt sie nicht, er gälte als fehlend. zsh ist nicht gemessen. Windows sieht beide (`claudeAbsent` in `win32-launch.ts`).
- **Ein Fehler von Claude kommt oft gar nicht an:** `aggregateSessionProviders` (`src/main/app/aggregate-sessions.ts`) antwortet mit Erfolg, sobald ein weiterer Anbieter antwortet. Gemini ist immer angemeldet, und `listGeminiAgents` antwortet auch ohne sein Programm mit einer leeren Liste. Scheitert nur Claude, gälten seine Sessions damit als beendet, und der Kern endete. Der E2E zu 33 zeigt das nicht, wenn sein Aufbau Gemini nicht anmeldet.
- **Ebenso einzelne Einträge:** Was `readAgents` nicht lesen kann, landet nur als Zahl im Protokoll (`onUnreadable`); die Session dazu gilt als beendet.

Was welcher Fall bedeutet, sofern eine Umgebung offen ist und sonst nichts den Kern hält:

| Fall | Hält den Kern | Was der Nutzer liest |
| --- | --- | --- |
| `claude` fehlt sicher, kein eigenes Programm gewählt | nein | nichts, der Kern endet |
| Etwas mit dem Namen ist da, startet aber nicht: ohne Recht, kaputter Link, kaputte `claude.cmd`; oder das gewählte Programm fehlt | ja | Claude Code startet nicht |
| Zeitgrenze überschritten, oder der Ordner eines Kontos schweigt | ja | Claude Code antwortet nicht |
| Exitcode ungleich 0, kein JSON, keine Liste, ein Eintrag nicht lesbar | ja | Antwort von Claude Code nicht lesbar |
| Die Suche nach `claude` scheitert selbst | ja | Claude Code startet nicht |
| Claude Code ist in Minimap ausgeschaltet | nein, wie heute | nichts, der Kern endet |
| `claude` fehlt nur kurz, etwa während eines Updates | solange der letzte Stand gilt und eine laufende Session nennt | eine Session läuft |

## Abnahmekriterien

- [ ] Fehlt `claude` sicher und hat der Nutzer kein eigenes Programm gewählt, hält der unbekannte Status der Sessions von Claude den Kern nicht, auch nicht mit alten Sessions im Ordner oder nach einem früher bekannten Stand. `minimap stop` und das erste Strg+C beenden ihn, nach dem geschlossenen Terminal endet er von selbst.
  - Prüfung: critical · Test an `held.ts` mit den echten Sessions und `claudeMissing` aus dem Fake: nie bekannt mit alter Session, verloren, je Weg des Endes; E2E mit fehlendem `claude` und einem Ordner mit alter Session · manual
- [ ] „Fehlt“ kommt allein aus einer frischen Suche in dem Moment, in dem der Kern enden soll, nie aus einem gemerkten Ergebnis, einem Exitcode oder dem Text einer Meldung. Findet sie `claude` an einem anderen Ort, gilt es nicht als fehlend.
  - Prüfung: critical · Test: gemerktes Fehlen und danach installiert; Exitcode 127 und `not-started`, während die Suche etwas findet; jeweils `not-checked` · manual
- [ ] Ist etwas mit dem Namen `claude` da, das nicht startet, hält der Kern: eine Datei ohne Ausführungsrecht, ein Link ohne Ziel, unter Windows eine kaputte `claude.cmd` und ein Ordner im PATH, der sich nicht einsehen lässt. Ebenso, wenn der Nutzer ein eigenes Programm gewählt hat, auch wenn es fehlt, und wenn die Suche scheitert oder ihre Zeitgrenze überschreitet.
  - Prüfung: critical · Test je Fall; Datei ohne Recht und Link ohne Ziel mit echter bash unter Linux und zsh unter macOS (`*.platform.test.ts`) · manual
- [ ] Überschreitet die Abfrage ihre Zeitgrenze, endet sie mit einem Exitcode ungleich 0 oder ist ihre Antwort kein JSON oder keine Liste, hält der Kern mit `not-checked`, sobald der letzte Stand nicht mehr gilt. Lässt sich nur ein Teil der Einträge lesen, hält er ebenso, bis eine Antwort wieder ganz lesbar ist.
  - Prüfung: critical · Test je Fall an `activity.ts` und `held.ts`, auch: ein lesbarer ruhender und ein unlesbarer Eintrag · manual
- [ ] Ein Fehler von Claude geht nicht verloren, weil ein anderer Anbieter antwortet. Mit Gemini, angemeldet oder ohne sein Programm, gelten die Sessions von Claude dann als unbekannt, nicht als beendet, und der Kern hält. Die Sessions von Gemini bleiben sichtbar.
  - Prüfung: critical · Test an `aggregate-sessions.ts` zusammen mit den echten Sessions und `held.ts`: Claude scheitert, Gemini antwortet leer und mit einer Session; der bestehende Test, dass Gemini ohne Claude weiter gelistet wird, bleibt grün · manual
- [ ] Ist Claude Code in Minimap ausgeschaltet, hält eine gescheiterte Abfrage von Claude den Kern nicht, auch wenn Gemini eingeschaltet ist. Eine Session, die der Kern als laufend kennt, hält ihn weiter.
  - Prüfung: critical · Test: alle Anbieter aus; nur Claude aus; Claude aus mit laufender Session in einem Terminal der App · manual
- [ ] Verschwindet `claude`, während der letzte bekannte Stand noch gilt und eine laufende Session nennt, hält diese den Kern mit `session-running`. Ist `claude` vorher wieder da, zählt die nächste Antwort, ohne Neustart.
  - Prüfung: critical · Test mit falscher Uhr: laufende Session, `claude` fehlt für weniger und für mehr als fünf Abfragen, danach wieder da · manual
- [ ] Hält der Kern, weil sich die Sessions nicht feststellen lassen, nennt die Ausgabe von `minimap stop` und des ersten Strg+C neben `not-checked` die Ursache aus einer geschlossenen Menge, in beiden Sprachen: Claude Code startet nicht, Claude Code antwortet nicht, Antwort von Claude Code nicht lesbar. Der Exitcode bleibt. Kein Pfad, keine Ausgabe von `claude` und kein Name eines Kontos steht darin.
  - Prüfung: critical · Test je Ursache an beiden Wegen: Grund, Wortlaut, Exitcode · manual
- [ ] Endet der Kern, weil `claude` fehlt, steht das einmal im Protokoll, ohne Pfad.
  - Prüfung: standard · Test des Eintrags · manual
- [ ] Die Suche läuft nur, wenn sonst nichts den Kern hält und der Status von Claude unbekannt ist, nie zweimal zugleich. Während der Kern nach dem geschlossenen Terminal wartet, startet er dafür nicht jede Sekunde eine Login-Shell.
  - Prüfung: standard · Test mit gezählten Aufrufen von `claudeMissing` über eine Minute mit falscher Uhr · manual
- [ ] Läuft außer den Sessions von Claude etwas, hält es den Kern auch ohne `claude`: ein Programm in einem Terminal, ein nativer Lauf, eine Session von Gemini, Arbeit einer Erweiterung, Ungespeichertes, ein offenes Fenster. Die App mit Fenster fragt beim Beenden wie bisher.
  - Prüfung: critical · Test je Grund mit fehlendem `claude`; die bestehenden Tests zu `held.ts`, `serve-core` und `quit` laufen durch · manual
- [ ] ADR `0059-kern-ohne-fenster-mit-lokaler-tuer` sagt, wann ein fehlendes `claude` als keine laufende Session gilt (E292) und dass jeder Zweifel den Kern hält.
  - Prüfung: review · Nachtrag im Diff · manual

## Comments

- 2026-12-25: Angelegt nach der Entscheidung des Nutzers (`claude-fehlt-haelt`, E292). Blockiert von 33, weil dessen `held.ts` hier geändert wird; kein Kriterium von 33 ändert sich.
- 2026-12-25 (Folgerungen des Autors, nicht eigens gefragt):
  - Als „wirklich nicht gefunden“ gilt derselbe Maßstab wie beim Löschen einer Sandbox (ADR `0048`): Jeder Zweifel und jedes selbst gewählte Programm halten.
  - Fehlt `claude` länger, als der letzte Stand gilt, endet der Kern nach E292 auch dann, wenn vorher eine Session im Hintergrund lief. Ob sie noch läuft, weiß dann niemand; von „deinstalliert“ ist das nicht zu unterscheiden.
  - Antwortete `claude agents` noch nie und kennt Minimap keine Session, hält den Kern weiter nichts, wie in 33 gebaut (KERN33-12), auch wenn die Abfrage aus einem anderen Grund scheitert.
- 2026-12-25 (Hinweis für den Bau): Dass ein Fehler von Claude hinter der Antwort von Gemini verschwindet, betrifft auch den gebauten Stand von 33. Es ist aus dem Code gelesen, nicht an der gebauten App erprobt; der erste Schritt ist ein Test, der es zeigt.
