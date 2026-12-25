# 67: Der Kern ohne Fenster endet mit der Sitzung des Systems

**What to build:** Meldet sich der Nutzer unter Windows oder Linux ab oder fährt der Rechner herunter, endet der Kern aus `minimap serve` ohne Fenster auch bei laufender oder ungespeicherter Arbeit. Er hält das System nicht auf und baut ab, soweit ihm Zeit bleibt.

**Type:** task

**Blocked by:** 33

**Status:** ready-for-agent

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 2 · Entscheidungen 256, 263, 284

**Anforderungen:** A25

Meilenstein M3; das Ticket hält M2 nicht auf. macOS steht in [64](64-hinweis-wenn-der-kern-das-abmelden-am-mac-aufhaelt.md), weil dort ein Hinweis dazugehört (E274).

Stand `pr-369/agenten-zugriff-33`, aus dem Code gelesen, nicht erprobt:

- **Windows:** `query-session-end` und `session-end` meldet Electron nur an Fenstern (`src/main/adapters/electron/app-shell.ts`). Ohne Fenster erfährt der Kern nichts, das System beendet ihn hart, und die Datei der Tür bleibt liegen. Liegt ein Fenster im Tray, hält der Kern `query-session-end` ohne ein Wort an, sobald etwas offen ist (`src/main/app/quit-flow.ts`).
- **Linux:** SIGTERM ist eine Bitte, bei SIGHUP endet der Kern, sobald ihn nichts mehr hält (`src/main/app/serve-core.ts`). Was mit laufender Arbeit geschieht, hängt davon ab, wer das Signal bekommt:
  - **CLI und Kern zugleich**, der Regelfall, wenn systemd einen Dienst oder die ganze Sitzung beendet (Vorgabe `KillMode=control-group`): Die CLI reicht ihres als Zeile `stop` weiter (`src/main/app/minimap-serve.ts`), der Kern zählt zwei Bitten binnen fünf Sekunden und endet sofort, auch mit laufender Session.
  - **Nur der Kern:** Er läuft weiter, bis die Arbeit zu Ende ist oder das System ihn hart beendet.

Woran der Kern das Ende der Sitzung erkennt:

| System | Zeichen | Was der Kern tut |
| --- | --- | --- |
| Windows | `session-end` an einem Fenster, das nie erscheint und nur dafür da ist | sofort die Schritte des Beendens |
| Linux, Herunterfahren und Neustart | `shutdown` von Electrons `powerMonitor` (Linux und macOS; der Kern nutzt es nur unter Linux) | im Ereignis sofort `preventDefault()`, dann die Schritte des Beendens, danach beendet er sich selbst |
| Linux, Abmelden von der grafischen Oberfläche | Verliert der Prozess seine Anzeige, endet er; das ist zu messen | nichts Eigenes, solange die Messung es bestätigt |
| Linux, Ende einer SSH- oder Textsitzung | die Eingabe der CLI endet, SIGHUP | gilt als geschlossenes Terminal (Folgerung aus E256, E263): Laufende Arbeit hält ihn |
| Linux, als Dienst gestartet (systemd): der Rechner fährt herunter | wie oben `shutdown` von `powerMonitor`, vor dem Signal an den Dienst | wie oben (E284) |
| Linux, als Dienst gestartet: der Nutzer meldet sich ab, und sein Dienst endet damit | SIGTERM, während der Dienstverwalter des Nutzers selbst endet (`systemctl --user is-system-running` nennt `stopping`); das ist zu messen | sofort die Schritte des Beendens (E284) |
| Linux, als Dienst gestartet: der Nutzer hält den Dienst an | SIGTERM an CLI und Kern zugleich, der Dienstverwalter läuft weiter | offen, siehe unten; bis dahin **eine** Bitte: Was danach noch läuft oder ungespeichert ist, hält ihn, höchstens bis zur Frist des Dienstverwalters |

Ohne `preventDefault()` schiebt Electron das Herunterfahren nicht auf (`node_modules/electron/electron.d.ts`, Ereignis `shutdown`); der Kern bekäme dann keine Zeit zum Abbauen. Wie lange der Aufschub reicht, begrenzt das System.

Ein einzelnes SIGTERM bleibt eine Bitte: Der Kern kann `kill` nicht vom Dienstverwalter des Systems unterscheiden. Aus demselben Grund darf ein und dieselbe Bitte, die über die CLI und als Signal am Kern ankommt, nicht als zwei zählen: E263 verlangt, dass laufende Arbeit den Kern hält, und durchsetzen darf nur der Nutzer mit dem zweiten Strg+C (A25).

Mehr als das kann der Kern beim Anhalten eines Dienstes nicht leisten. In der Vorgabe `KillMode=control-group` schickt systemd SIGTERM an jeden Prozess der cgroup, also auch an die Sessions, die der Kern gestartet hat; `detached` gibt ihnen eine eigene Session von Unix, keine eigene cgroup. Eine Session, die auf SIGTERM endet, ist damit weg, ohne dass der Kern etwas beendet hat, und hält ihn nicht mehr. Mit `KillMode=mixed` oder `process` bekommt nur die CLI das Signal: Es kommt nur eine Bitte an, und die Sessions laufen weiter, bei `mixed` bis zur Frist. Das folgt aus dem Handbuch (`systemd.kill`) und dem Code und ist nicht mit einer Unit erprobt.

**Offene Frage (Plan, Abschnitt „Offen“):** Endet der Kern auch mit laufender Arbeit, wenn der Nutzer den Dienst anhält, in dem `minimap serve` läuft? E284 nennt Abmelden und Herunterfahren, nicht das Anhalten eines Dienstes. Empfohlen ist ja: Der Nutzer hat das Ende ausdrücklich verlangt, und der Dienstverwalter beendet in seiner Vorgabe die meisten Sessions gleich mit, den Kern spätestens nach der Frist hart. Bis zur Antwort gilt das Engere (E263): Was nach dem Signal noch läuft oder ungespeichert ist, hält ihn. Lautet die Antwort ja, legt dieses Ticket das Zeichen dafür fest; die doppelte Zustellung allein ist keins.

## Abnahmekriterien

- [ ] Windows: Beendet das System die Sitzung, während der Kern ohne Fenster läuft, laufen sofort und ohne Rückfrage die Schritte des Beendens, auch mit laufender Session und mit ungespeicherter Änderung in einem Fenster im Tray. Reicht die Zeit, ist die Datei der Tür danach weg.
  - Prüfung: critical · Test des Ablaufs mit `session-end` aus dem Fake der Hülle, je Art von Arbeit; von Hand unter Windows: abmelden und herunterfahren mit laufender Session · manual
- [ ] Windows: Ist kein Fenster offen, hält der Kern `query-session-end` nie an, auch nicht mit laufender Arbeit. Mit offenem Fenster fragt die App wie bisher.
  - Prüfung: critical · Test je Fall: ohne Fenster, nur im Tray, offenes Fenster · manual
- [ ] Das Fenster, das nur dem Zeichen dient, entsteht nur im Kern aus `minimap serve` und nur unter Windows. Es erscheint nirgends, lädt keine Seite, hält den Kern nicht, zählt für `minimap stop`, Strg+C, `core.status` und das Beenden nach dem letzten Fenster nicht als Fenster und lässt die Operationen der Ansicht weiter `no-window` antworten.
  - Prüfung: critical · Test je genanntem Weg; Lauf am gebauten Paket unter Windows · manual
- [ ] Linux: Meldet das System das Herunterfahren oder den Neustart, ruft der Kern noch im Ereignis `preventDefault()` auf, führt sofort die Schritte des Beendens aus, auch mit laufender Arbeit, und beendet sich danach selbst. Reicht die Zeit, ist die Datei der Tür danach weg. Das gilt auch, wenn er als Dienst läuft. Unter macOS und Windows meldet er sich für dieses Ereignis nicht an. Gibt es den Dienst nicht, der es meldet (logind), startet der Kern trotzdem und bleibt bei seinem Verhalten auf SIGTERM.
  - Prüfung: critical · Test des Ablaufs mit dem Ereignis aus dem Fake der Hülle, auch mit einem Schritt, der warten lässt. Der Fake verhält sich wie Electron: Ohne `preventDefault()` im Ereignis fährt er sofort herunter, und der wartende Schritt kommt nicht zu Ende; der Test ist ohne den Aufruf rot. Start ohne System-Bus; von Hand unter Linux: herunterfahren mit laufender Session, einmal aus dem Terminal und einmal als Dienst gestartet · manual
- [ ] Linux: Nach dem Abmelden von der grafischen Oberfläche läuft kein Prozess des Kerns mehr, auch mit laufender Session. Die Messung steht unter `## Comments`. Bleibt der Kern dabei übrig, beendet er sich, sobald seine grafische Sitzung bei logind endet (Zustand `closing`).
  - Prüfung: critical · Messung von Hand unter X11 und Wayland; Test des Zusatzes, falls er nötig ist · manual
- [ ] Linux, als Dienst des Nutzers gestartet: Meldet er sich ab und endet der Dienst damit, laufen sofort die Schritte des Beendens, auch mit laufender Session (E284). Die Messung, woran der Kern es erkennt, steht unter `## Comments`. Trägt kein Zeichen, steht das dort und im ADR, und der Dienstverwalter beendet den Kern nach seiner Frist hart.
  - Prüfung: critical · Messung von Hand mit einer Unit von systemd; Test des Ablaufs mit dem gemessenen Zeichen aus einem Fake · manual
- [ ] Ein einzelnes SIGTERM, SIGHUP und das geschlossene Terminal wirken wie in 33: Laufende Arbeit hält den Kern.
  - Prüfung: critical · Bestehende Tests zu `serve-core` laufen unverändert, bis auf einen in `serve-core.busy.test.ts`: „das zweite Strg+C wartet nicht auf die Prüfung des ersten, und die sagt danach nichts mehr“ schickt seine zweite Bitte auf demselben Weg (`on.line('stop')` zweimal statt `on.line('stop')` und `on.signal('stop')`); seine Erwartungen bleiben · manual
- [ ] Linux, als Dienst gestartet, ohne dass Rechner oder Sitzung enden: Bekommen CLI und Kern dasselbe SIGTERM zugleich, zählt das als eine Bitte. Was danach noch läuft oder ungespeichert ist, hält den Kern, und die Ausgabe nennt einmal, was ihn hält; hält ihn nichts, endet er geordnet mit Exitcode 0. Ein zweites Strg+C und ein zweites Signal auf demselben Weg binnen fünf Sekunden beenden ihn weiter (A25).
  - Prüfung: critical · Test an `serve-core`: Zeile der CLI und Signal am Kern in beiden Reihenfolgen, mit und ohne laufende Session, dazu je Weg zweimal; von Hand `systemctl --user stop` mit zwei Units von systemd, der `KillMode` steht im Beleg: mit `control-group` und einer Session, die SIGTERM übersteht (etwa ihr Programm unter `trap '' TERM`), und mit `mixed` und einer gewöhnlichen Session. Beide Male läuft der Kern bis zur Frist weiter und nennt den Grund · manual
- [ ] Beendet das System den Kern hart, ist der nächste Start sauber: Er schreibt die liegen gebliebene Datei der Tür neu, und nichts wird von selbst fortgesetzt.
  - Prüfung: critical · E2E: Kern mit laufender Session hart beenden, neu starten · manual
- [ ] ADR `0059-kern-ohne-fenster-mit-lokaler-tuer` nennt je System, woran der Kern das Ende der Sitzung erkennt, was er dann tut und wo ihn das System hart beendet (E284), dazu das Verhalten als Dienst: beim Herunterfahren, beim Abmelden, beim Anhalten des Dienstes und bei doppelt zugestelltem Signal, und dass systemd in der Vorgabe `KillMode=control-group` auch die Prozesse der Sessions beendet.
  - Prüfung: review · Nachtrag im Diff · manual

## Comments

- 2026-12-25: Angelegt nach der Prüfung von E284 (`abmelden-beendet-kern`). Das Verhalten beim Ende der Sitzung stand als Kriterium in 64, einem Ticket für macOS mit `needs-triage`, und war so nicht baubar. Folgerungen des Autors, nicht eigens gefragt: Das Ende einer SSH- oder Textsitzung zählt als geschlossenes Terminal, und ein einzelnes SIGTERM bleibt eine Bitte.
- 2026-12-25 (Prüfung, EIN336-1 und EIN336-2): Das vierte Kriterium verlangt jetzt `preventDefault()`, und der Fake prüft es; ohne den Aufruf schiebt Electron nicht auf. Neu sind die zwei Kriterien zum Dienst. Der alte Satz „wartet, bis das System ihn hart beendet“ stimmte im Regelfall nicht: Erreicht SIGTERM CLI und Kern zugleich, endet der gebaute Kern sofort. Beim Herunterfahren entspricht das E284, aber nur aus Versehen; ein angehaltener Dienst verlöre so nach E263 geschützte Arbeit. Kein Kriterium ist gelockert.
- 2026-12-25 (Nachprüfung zu EIN336-2): Zwei Berichtigungen.
  - Das Kriterium zum einzelnen SIGTERM ließ alle Tests zu `serve-core` unverändert; einer davon verlangt aber, dass die Zeile der CLI und ein Signal am Kern zusammen durchsetzen, also genau die doppelte Zustellung. Beides zugleich war nicht erfüllbar. Er darf darum den Weg seiner zweiten Bitte ändern. Seine Aussage, dass die zweite Bitte nicht auf die Prüfung der ersten wartet, bleibt, und zweimal derselbe Weg setzt weiter durch (A25).
  - „Laufende Arbeit hält ihn“ versprach beim Anhalten eines Dienstes mehr, als der Kern leisten kann: systemd beendet in der Vorgabe auch die Prozesse der Sessions. Das Kriterium verlangt jetzt, was am Kern liegt, und die Prüfung von Hand nennt den `KillMode`. Was der Kern dafür tun muss, ist gleich geblieben.
