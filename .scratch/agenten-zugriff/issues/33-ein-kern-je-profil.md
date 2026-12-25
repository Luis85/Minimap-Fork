# 33: Ein Kern je Profil: `serve` und App teilen einen Prozess

**What to build:** Je Profil läuft genau ein Kern: `minimap serve` und die App nehmen dieselbe Einzelinstanz-Sperre, ein Start der App neben einem Kern ohne Fenster öffnet das Fenster im selben Prozess, und `minimap stop` beendet einen mit `serve` gestarteten Kern.

**Type:** task

**Blocked by:** 32

**Status:** ready-for-agent

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 2 · Entscheidungen 14, 17, 18, 23

**Anforderungen:** A1, A25

Befehle außerhalb des Katalogs zweigen vor `parseCli` ab wie `ecs` (`src/main/app/minimap-cli.ts`); an der Tür sind `stop` und die Verwaltung der Tokens weitere Rahmen neben Aufruf und `list` (`src/shared/agent-api/door-frames.ts`, Stand Pull Request #351). Geteilte Dateien mit 32 und 34: `src/main/app/compose.ts`, `src/main/adapters/electron/app-shell.ts`, `src/main/app/minimap-cli.ts`.

## Abnahmekriterien

- [ ] Läuft die App mit Fenster, startet `minimap serve` keinen zweiten Prozess: Der Befehl meldet als Wort, dass der Kern schon läuft, und endet mit Exitcode 0. Die Befehle der CLI erreichen die laufende App.
  - Prüfung: standard · E2E: ein Prozess je Profil gezählt, Datei der Tür unverändert · manual
- [ ] Läuft ein Kern aus `minimap serve` und der Nutzer startet die App, öffnet derselbe Prozess ein Fenster; es entsteht kein zweiter Kern, und die Tür antwortet durchgehend.
  - Prüfung: standard · E2E: zweiter Start, Prozesskennung des Kerns gleich, Fenster sichtbar · manual
- [ ] Schließt der Nutzer dieses Fenster wieder, läuft der mit `serve` gestartete Kern weiter und die Tür antwortet. Eine normal gestartete App verhält sich beim Schließen des letzten Fensters je System wie heute.
  - Prüfung: standard · E2E beider Wege; die bestehenden Tests zum Beenden laufen durch · manual
- [ ] `minimap stop` beendet einen mit `serve` gestarteten Kern ohne Fenster und ohne laufende Session geordnet (Datei der Tür weg, `serve` endet mit Exitcode 0); ohne laufenden Kern antwortet er `app-not-running`. `minimap --help` nennt `stop`.
  - Prüfung: standard · E2E: `stop` aus einem zweiten Terminal, danach `app-not-running` · manual
- [ ] Läuft eine Session oder ist ein Fenster offen, beendet `minimap stop` nichts: Der Befehl antwortet mit einem geschlossenen Grund, der sagt, was ihn hält, und der Kern läuft weiter (E23).
  - Prüfung: review · Test beider Fälle: Kern und Session laufen nach dem Befehl weiter, Grund und Exitcode geprüft · manual
- [ ] Zwei gleichzeitige Starts (`serve` und App, oder zweimal `serve`) ergeben genau einen Kern und eine Datei der Tür.
  - Prüfung: review · Test mit zwei gleichzeitigen Starts, mehrfach wiederholt · manual
- [ ] Strg+C im Terminal von `minimap serve` wirkt wie `minimap stop`: Hält eine Session oder ein Fenster den Kern, nennt die Ausgabe als Wort, was ihn hält, und der Kern läuft weiter. Ein zweites Strg+C binnen fünf Sekunden beendet den Kern (A25).
  - Prüfung: critical · E2E je System: Signal bei laufender Session, zweites Signal; Exitcode und Datei der Tür geprüft · manual
- [ ] Wird das Terminal geschlossen, in dem `minimap serve` läuft, endet der Kern, außer laufende oder ungespeicherte Arbeit oder ein offenes Fenster hält ihn (E256, E263).
  - Prüfung: review · E2E je System mit einem Pseudo-Terminal, das geschlossen wird; Entscheidung des Nutzers im Kommentar des Tickets · manual
- [ ] (E263) Eine laufende Session, ungespeicherte Änderungen (auch in einem Fenster im Tray) und ein offenes Fenster halten den Kern bei `minimap stop`, beim ersten Strg+C, bei einem Signal und beim Schließen des Terminals. Die ersten drei nennen den Grund als Wort. Nach dem Schließen des Terminals läuft der Kern weiter und endet von selbst, sobald ihn nichts mehr hält; hält ihn nichts, endet er sofort. Was ihn hält, entscheidet eine Stelle.
  - Prüfung: critical · Unit je Grund und je Weg; E2E mit Session, Programm, ungespeicherter Datei und offenem Fenster, je mit geschlossenem Terminal · manual
- [ ] (SERVE-3) Ein zweites `minimap serve`, während der erste Kern noch startet, öffnet kein Fenster und meldet „Kern läuft schon“ mit Exitcode 0 statt `start-failed`.
  - Prüfung: review · E2E mit zwei gleichzeitigen Starts, mehrfach; Unit: Die Tür antwortet erst später · manual
- [ ] (SERVE-4) Läuft der Kern unter Linux ohne Anzeige, öffnet ein Start der App dort kein Fenster: Der Kern läuft weiter, und der zweite Start nennt den Grund als Wort.
  - Prüfung: review · E2E ohne Anzeige: Prozesskennung des Kerns gleich, Tür antwortet, Text und Exitcode des zweiten Starts · manual

## Comments

- 2026-12-25 (Entscheidung des Nutzers): E261: Ein Fenster, das nur noch im Tray liegt, zählt nicht als offen; `minimap stop` und das erste Strg+C beenden den Kern dann. E256 bestätigt das letzte Kriterium: Geht das Terminal zu, endet der Kern. In keinem Kriterium, aber im Plan und im ADR `0059-kern-ohne-fenster-mit-lokaler-tuer`: `minimap stop` verlangt ein interaktives Terminal.
- 2026-12-25 (Entscheidung des Nutzers): E263 („laufende und ungespeicherte arbeit immer schützen“) ergänzt E256 und E261 und fasst das Kriterium zum geschlossenen Terminal neu; Wortlaut im Plan, Kriterium oben.
- 2026-12-25 (Entscheidung des Art-Directors, folgt aus E261): Ein Fenster ist offen, wenn es nicht geschlossen und nicht im Tray ist, auf jedem System. Minimiert und unter macOS mit Cmd+H ausgeblendet zählen als offen. „Sichtbares Fenster“ in E263 meint genau das, nie `isVisible()`.
- 2026-12-25 (Bau): Was den Kern hält, steht in `src/main/quit/held.ts`. Außer den drei Fällen aus E263 zählen ein Programm in einer Shell und die Arbeit einer Erweiterung, wie in der Rückfrage beim Beenden; lässt sich etwas nicht feststellen, hält es auch (`not-checked`). Nicht gezählt werden ein Autopilot, der gerade nichts startet, Sandboxes ohne Arbeit und Sessions aus `claude --bg` in Ordnern ohne Fenster; die beendet der Kern nicht.
- 2026-12-25 (Bau): Eine mit der App gestartete Minimap beendet `minimap stop` nie, auch nicht im Tray (`not-served`). `minimap stop` setzt nichts durch; das kann nur ein zweites Strg+C oder Signal.
- 2026-12-25 (Bau): Abmelden und Herunterfahren gehören nicht zu E263: Dort tut der Kern, was die App mit Fenster tut. Das ist für Windows, macOS und Linux nur aus dem Code gelesen, nicht erprobt. Beendet Windows oder Linux den Kern hart, endet auch laufende Arbeit, und unter Windows bleibt ohne Fenster die Datei der Tür liegen; der nächste Start schreibt sie neu.
- 2026-12-25 (Bau): Der Tray kommt im Kern aus `minimap serve` erst mit dem ersten Fenster; „Beenden“ dort fragt wie in der App.
- 2026-12-25 (Entscheidung des Nutzers): E274: Der Hinweis beim Abmelden unter macOS ist nicht Teil dieses Tickets; ihn baut [64](64-hinweis-wenn-der-kern-das-abmelden-am-mac-aufhaelt.md).
- 2026-12-25 (Art-Director, nach E256 und E263 des Nutzers): Das Kriterium zum geschlossenen Terminal ist nachgeführt. Vorher: „Wird das Terminal geschlossen, in dem `minimap serve` läuft, endet der Kern. Das ist ein Vorschlag des Autors in A25; die Abnahme bestätigt oder ändert ihn.“ Der Nutzer hat den Vorschlag mit E256 bestätigt und mit E263 geändert.
- 2026-12-25 (Art-Director): Ein Programm in einer Shell und die Arbeit einer Erweiterung sind laufende Arbeit im Sinn von E263 und halten den Kern, ebenso, was sich nicht feststellen lässt. Eine Shell, in der nichts läuft, hält ihn nicht.
- 2026-12-25 (Bau): Electrons Einzelinstanz ist unter Linux nicht atomar: Zwei Prozesse, die sie zugleich anfordern, bekamen sie in 35 von 1057 Paaren beide (Electron 45, nacktes Programm), und in 1 von 60 doppelten Starts liefen zwei Kerne. `startTurn` lässt die Starts einzeln an diese Stelle, für App und `serve`; so gemessen 0 von 1056.
- 2026-12-25 (Bau, Behebung der Befunde KERN33-2 bis -8, -10, -11): Geänderte und entfallene Erwartungen gegenüber `5b5ff594e` (KERN33-8), je mit der Entscheidung, die sie trägt:
  - `quit-flow.if-quiet.test.ts` ist entfallen, denn `requestIfQuiet` gibt es nicht mehr: Was hält, entscheidet `held.ts`, danach beendet `end` ohne Rückfrage. „Ist etwas offen, geschieht nichts“ und „läuft schon eine Rückfrage, bleibt sie die eine“ gelten im Ablauf jetzt umgekehrt (`quit-flow.serve.test.ts`): Das Ende überholt beide (A25: Das zweite Strg+C beendet trotzdem). Der dritte und vierte Fall stehen dort weiter, mit `end`.
  - `serve-core.busy.test.ts` und `serve-core.test.ts`: Zwei `stop` oder zwei Signale direkt nacheinander meldeten zweimal `busy`; jetzt beendet das zweite den Kern (A25). `busy` nennt den Grund, auch in `core-events.test.ts`, `minimap-serve.test.ts` und im E2E (E263). Die Zahl der Versuche ohne CLI ist nicht mehr festgelegt, nur dass er endet, sobald ihn nichts mehr hält (E263).
  - „Verborgenes Fenster“ heißt überall „im Tray“, und ein minimiertes zählt als offen (E261 und die Folge vom Art-Director): Darum fragt der Ablauf auch bei einem minimierten Fenster, und Dialoge gehen dann auf. Eine offene Umgebung allein hält nicht mehr, nur Ungespeichertes oder Laufendes darin (E261, E263).
  - `leave.unsaved.test.ts`: Eine offene Seite, deren Hauptrahmen lädt, galt als „nichts zu verlieren“, jetzt als nicht feststellbar (E263, KERN33-2). Bei `askToLeave` gilt das Laden weiter als Zustimmung, aber nur noch das des Hauptrahmens.
  - `serve und App zugleich` (E2E) fragt mit einem Token: Der Exitcode von `view windows` ist darum 0 statt 3; dazu kommen das geprüfte Fenster und fünf Runden (Kriterium 6). `coreWindows` und `runningCore.windows` antworten in den Tests synchron, die Erwartungen sind gleich (SERVE-4).
- 2026-12-25 (Bau): Ist in einer offenen Umgebung der Status der Sessions nicht feststellbar, hält der Kern mit `not-checked` (KERN33-4). Das gilt auch, wenn `claude` dauerhaft fehlt, der Ordner aber alte Sessions hat: Dann endet er erst, wenn das Fenster der Umgebung wirklich zu ist, Claude in Minimap ausgeschaltet ist oder jemand zweimal Strg+C drückt.
- 2026-12-25 (Bau): Ein zweiter Start ohne eigene Anzeige wartet bis zu fünf Sekunden auf die Tür eines startenden Kerns und blockiert dabei; gäbe er die Kontrolle ab, beendete Electron ihn an der fehlenden Anzeige. Ob die Anzeige antwortet, liest er aus `/proc/net/unix`; bei X über das Netz (`ssh -X`) geht das nicht, dort steht der Satz zuerst auf stderr, und Electron endet danach selbst.
- 2026-12-25 (Bau, KERN33-12): Geht der Status der Sessions verloren, nachdem er schon bekannt war, hält der Kern mit `not-checked`, solange eine Umgebung offen ist, auch ohne gelistete Session: Eine gerade gestartete im Hintergrund hat noch kein Transkript. Dasselbe gilt, wenn nur ein Konto nicht mehr antwortet. Antwortete `claude agents` noch nie und gibt es keine Session, hält nichts.
- 2026-12-25 (Entscheidung des Nutzers, `abmelden-beendet-kern` und `autopilot-haelt-kern`): E284: Abmelden und Herunterfahren gehören nicht zum Schutz aus E263; der Kern soll dort enden wie die App mit Fenster, auch bei laufender oder ungespeicherter Arbeit. Der gebaute Stand auf `pr-369/agenten-zugriff-33` leistet das nur zum Teil (aus dem Code gelesen, nicht erprobt): Mit laufender Arbeit läuft der Kern bei SIGHUP und bei einem SIGTERM, das nur ihn erreicht, weiter, bis sie zu Ende ist oder das System ihn hart beendet. Bekommen CLI und Kern SIGTERM zugleich, der Regelfall bei systemd, zählt er zwei Bitten und endet sofort, auch mit laufender Session; beim Anhalten eines Dienstes ist das so gewollt (E289), geordnet und bei jedem Weg des Signals macht es 67; unter Windows erfährt er ohne Fenster nichts vom Ende der Sitzung; unter macOS bricht er das Abmelden ab. Den Rest bauen [67](67-der-kern-ohne-fenster-endet-mit-der-sitzung-des-systems.md) (Windows, Linux) und [64](64-hinweis-wenn-der-kern-das-abmelden-am-mac-aufhaelt.md) (macOS). E285: Ein eingeschalteter Autopilot, der gerade nichts startet, hält den Kern nicht; das bestätigt den gebauten Stand. Kein Kriterium dieses Tickets ändert sich.
- 2026-12-25 (Bau, M2-19): Fällt nur Claude aus, während ein anderer Anbieter antwortet, meldet die Zusammenführung (`aggregate-sessions.ts`) das Konto als nicht gelesen. Der Status seiner Sessions gilt dann noch einige Abfragen und danach als unbekannt, nicht mehr als beendet, auch in der Oberfläche; der Kern hält mit `not-checked`. Antwortete Claude noch nie, hält nur eine Session von Claude, keine eines anderen Anbieters.
- 2026-12-25 (Bau, M2-19, angesehen und gelassen): Fehlt nur die Liste der Transkripte (`listSessions`), nennt `claude agents` laufende Sessions weiter, und sie halten den Kern. Einträge von `claude agents` ohne lesbare Kennung halten ihn nicht: Sie nennen keine Session und keinen Ordner, und ein neues Format von Claude hielte sonst jeden Kern für immer; sie stehen im Protokoll. Ein später ergänztes Konto, das nie antwortet, hält ihn (M2-17, die vorsichtige Seite).
- 2026-12-25 (Entscheidung des Nutzers, `claude-fehlt-haelt`): E292: Wird `claude` wirklich nicht gefunden, gilt das als keine laufende Session. Scheitert die Abfrage aus einem anderen Grund, hält der Kern weiter. Das baut [68](68-fehlt-claude-auf-dem-rechner-haelt-das-den-kern-nicht.md); kein Kriterium dieses Tickets ändert sich.
