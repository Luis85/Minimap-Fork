# 363: E2E-Test misst die Leistung auf Verlangen

**What to build:** Ein Befehl startet die gebaute App mit einem festen, großen Testprojekt, spielt die wichtigsten Wege am Handy durch und gibt die Rangliste aus 361 mit den Zeiten je Weg aus.

**Type:** task

**Blocked by:** 361 (kleine Fassung: Rangliste und Agenten-API)

**Status:** ready-for-agent

Meldung: FB-140 · Verwandt: 313, 350, 359, 362 (Vergleich), terminal/62 (Eingabe-Latenz), performance/13 (Messprofil)

Plan: [Nahtlos weiterarbeiten](../specs/nahtlos.md)

## Anlass

„wenn wir die performance messen können macht es doch auch sinn einen e2e test für die performance messung zu schreiben der bei bedarf ausgeführt werden kann. Das muss auch noch vor release rein“ (28.12.2026)

**Nutzen:** Dieselbe Messung lässt sich vor und nach einer Behebung wiederholen, ohne die App des Nutzers zu belasten oder neu zu starten.

**Entscheidung des Nutzers (28.12.2026):** „das soll noch in 372 rein“, also vor dem Merge von #372.

## Befund

**Belegt** (gelesen auf `feature/idee-bis-backlog`, 28.12.2026):

- `tests/e2e/run.mjs` kennt mit `--stage=latenz` bereits eine Stufe, die nur auf Verlangen läuft. Sie misst die Eingabe im Terminal (`tests/e2e/messen/eingabe-latenz.e2e.mjs`), ausdrücklich als Messung und nicht als Prüfung.
- `tests/e2e/support/phone.mjs` öffnet die gebaute Handyseite in einem eigenen Prozess gegen den echten Server der App. Job 18 benutzt das.
- `.github/workflows/electron-e2e.yml` lässt sich von Hand starten.

**Grenze:** Das Handy im Test ist ein Electron-Fenster in Handygröße. Es sagt nichts über Safari, das iPhone oder das Mobilfunknetz. Gemessen werden vor allem Rechner und Hauptprozess, wo 313 und 350 die Last gefunden haben.

## Vorschlag

Eine weitere Stufe nach dem Vorbild von `latenz`, etwa `--stage=leistung`. Wege: Projekt öffnen, Chatübersicht, Chat mit langem Verlauf öffnen, Backlog öffnen, Seite eines Pull Requests öffnen, Nachricht senden bis zur Bestätigung. Einmal in Ruhe und einmal, während mehrere Chats arbeiten.

## Abnahmekriterien

- [x] Ein Befehl misst alle genannten Wege, in Ruhe und unter Last, und gibt je Weg Anzahl, Median, 90-%-Wert und längsten Lauf aus, dazu die Rangliste aus 361 und die Stillstände des Hauptprozesses.
  - Prüfung: review · Befehl einmal ausführen, Ergebnis im Ticket ablegen · manual
- [ ] Das Testprojekt ist künstlich, bei jedem Lauf gleich und groß genug, um die Last aus 350 zu zeigen. Zahl der Tickets, Pull Requests, Chats und Nachrichten steht im Ergebnis.
  - Prüfung: review · Auf dem Stand vor der Behebung von 350 ist das zu häufige Lesen des Boards in der Rangliste zu sehen · manual
- [x] Der Lauf nutzt ein eigenes Profil, den nachgestellten Agenten und keine Verbindung zu GitHub oder einem Anbieter. Er kostet keine Tokens und berührt die laufende App nicht.
  - Prüfung: critical · Lauf neben einer offenen App; deren Profil und Sessions bleiben unverändert · manual
- [x] Der Test läuft nur auf Verlangen, am Rechner und von Hand gestartet in der CI. In den Prüfungen eines Pull Requests läuft er nicht mit.
  - Prüfung: standard · Test des Laufplans: Ohne den Schalter ist die Stufe nicht dabei · standard
- [x] Zeiten lassen den Lauf nicht scheitern, weil Rechner verschieden schnell sind. Er scheitert, wenn ein Weg nicht ans Ziel kommt oder die Messung fehlt.
  - Prüfung: standard · Test mit einem Weg, der nicht ankommt, und mit einer langsamen, vollständigen Messung · standard
- [x] Das Ergebnis liegt auch als Datei vor, mit Commit, Betriebssystem, Prozessorkernen und Speicher, damit zwei Läufe auf demselben Rechner vergleichbar sind.
  - Prüfung: standard · Test des Dateiformats, ohne Pfade und Rechnernamen · standard
- [x] Drei Läufe hintereinander auf demselben Stand sind durchgeführt, und ihre Streuung steht im Ticket. Daraus geht hervor, ab welchem Unterschied eine Änderung zählt.
  - Prüfung: review · Zahlen im Kommentar · manual
- [x] Die Anleitung aus 361 nennt den Befehl und die Grenze zum echten iPhone.
  - Prüfung: standard · `docs/howto` · manual

## Comments

- 28.12.2026, Feedback: angelegt aus FB-140. Feste Grenzwerte sind bewusst nicht dabei; sie lassen sich ergänzen, sobald die Streuung bekannt ist. Der Rechner des Nutzers hat wenig Speicher: Ob der Lauf dort neben der App Platz hat, ist beim Bau zu prüfen, sonst läuft er in der CI.
- 28.12.2026, Projektleitung: Freigegeben, vor 0.1.0, als Erstes nach dem Merge von #372.
- 28.12.2026, Projektleitung: Entscheidung des Nutzers: noch in #372, nach 361 in kleiner Fassung. Ersetzt den vorigen Eintrag.
- 29.12.2026, Umsetzung: **Gebaut und dreimal gemessen** (`halt/372-363`, `0bdd4dc3b0`). Befehl: `node tests/e2e/run.mjs --stage=leistung`, Anleitung in `docs/howto/leistung-messen.md`. Testprojekt: 400 Tickets, 60 Pull Requests, 110 Chats, einer davon mit 4.000 Nachrichten; unter Last arbeiten 4 Chats. Rechner des Nutzers (Linux, 8 Kerne, 8 GB), eigenes Profil, je 10 Durchgänge. Drei Läufe, Median und höchster 90-%-Wert in ms:

  | Weg | In Ruhe | 90 % | Unter Last | 90 % |
  | --- | --- | --: | --- | --: |
  | Projekt öffnen | 48 · 46 · 47 | 60 | 43 · 43 · 44 | 54 |
  | Chatübersicht öffnen | 44 · 56 · 47 | 62 | 40 · 40 · 52 | 60 |
  | Chat mit langem Verlauf öffnen | 125 · 129 · 130 | 141 | 127 · 122 · 120 | 147 |
  | Backlog öffnen | 132 · 128 · 125 | 153 | 127 · 120 · 130 | 139 |
  | Pull Request öffnen | 92 · 92 · 90 | 439 | 83 · 90 · 92 | 439 |
  | Nachricht senden bis zur Antwort des Ersatzes | 480 · 480 · 491 | 531 | 488 · 497 · 482 | 615 |

  - **Stillstände des Hauptprozesses: keine,** in allen sechs Abschnitten. Der längste einzelne Weg dauerte 716 ms (Pull Request unter Last).
  - **Ab wann ein Unterschied zählt:** Die Mediane lagen höchstens 16 ms auseinander. Als Faustregel zählt eine Änderung ab 20 ms.
  - **Erst falsch gemessen, dann berichtigt:** Die ersten drei Läufe zeigten für „Pull Request öffnen“ 0,9 s. Das lag am Testtreiber, der nach 270 ms erst bei 770 ms wieder nachsieht. Die Messung schaut jetzt alle 10 ms nach.
  - **Bleibt als Befund:** Einen Pull Request zu öffnen dauert etwa jedes zweite Mal rund 350 bis 450 ms statt 25 bis 100 ms. In der Zeit wartet das Handy auf den Rechner (`/pull-at-once`). Vermutet: Der Rechner liest dann neu; Prüfweg: die Anfrage im Hauptprozess mit und ohne frisch Gelesenes vergleichen. Unter dem Zielwert von 1 s, aber über den 0,3 s für den Regelfall.
  - **Grenzen:** Das Handy ist ein Electron-Fenster am selben Rechner, ohne Netz und ohne Safari. Es ist nicht der Server des Nutzers und nicht sein Bestand; den Nachweis dort ersetzt die Messung nicht.
  - **Offen:** der Vergleich mit dem Stand vor 350 (zweites Kriterium) und der ausdrückliche Beleg, dass Profil und Sessions einer daneben laufenden App unverändert bleiben (drittes Kriterium).
- 29.12.2026, Umsetzung: **Die 350 bis 450 ms beim Öffnen eines Pull Requests sind erklärt** (Code gelesen, passt zu den Zeiten der Anfragen). Ohne Verbindung zu GitHub vergleicht der Rechner den Branch mit Git und merkt sich das Ergebnis 3 s (`device-sessions/pull-views.ts`, `PROBLEM_FRESH_MS`). Etwa jede zweite Runde der Messung liegt innerhalb der Frist. Das erste Öffnen kostet also rund 0,4 s, ein zweites kurz danach fast nichts. Geändert habe ich nichts: Es bleibt unter 1 s, und ein längeres Merken zeigte nach einem Commit einen alten Stand.
- 29.12.2026, Umsetzung: **Drittes Kriterium belegt.** Ein ganzer Lauf mit `strace` über alle seine Prozesse, während der Server des Nutzers mit dessen Profil lief (98.088 Aufrufe: Dateien öffnen, umbenennen, löschen, anlegen, verbinden, Signale). Kein Schreibzugriff auf `~/.config/Minimap`, `~/.claude`, `~/.minimap-remote`, `~/.codex` oder `~/.gemini`. Gelesen wurde dort dreimal: zweimal suchte die Testinstanz unter `~/.minimap-remote` eine Datei ihres eigenen Testprofils, die es nicht gibt; einmal öffnete der Löschschutz der Befehlszeile, aus der ich startete, seine eigene Datei. Alle 18 Signale gingen an eigene Prozesse, keine Verbindung ging an Port 47831 oder 47832. Nach außen gingen Verbindungen nur an Adressen von Google, vermutlich die eigenen Abrufe von Chromium (Prüfweg: Netzprotokoll von Electron); keine an GitHub oder einen Anbieter. Grenze: Daneben lief der Server ohne Fenster, nicht die App mit Fenster.
- 29.12.2026, Umsetzung: **Zweites Kriterium nicht erfüllt.** Das Testprojekt hatte keine Worktrees, und das Lesen der Boards stand nicht in der Rangliste. Ergänzt: ein dritter Abschnitt, in dem zwölf Worktrees dazukommen, und die Namen `board.folder` und `board.worktree`. **Gegenprobe:** Mit herausgenommener Behebung aus 350 (`d11776e75a`, nur `board-folders.ts`) liest die App genauso oft wie mit ihr, je Worktree einmal. Der alte Fehler ist so also nicht zu sehen. Vermutet: Seit 373 teilen sich gleichzeitige Leser eine Lesung, und das verdeckt ihn (Prüfweg: auch 373 herausnehmen). Den Stand vor 350 selbst kann die Messung nicht prüfen, die Aufzeichnung aus 361 fehlt dort.
  - **Nebenbefund:** Kommen zwölf Worktrees dazu, rechnet der Hauptprozess 8,7 s in 16 s statt 4,5 s in 14 s, davon 8 s ohne Namen. Kein Stillstand, aber einen Pull Request zu öffnen dauert dann bis rund 0,95 s. Ursache offen; Prüfweg: CPU-Profil dieses Abschnitts.
- 29.12.2026, 08:50 Uhr, Umsetzung: **Berichtigung zum Nebenbefund.** Die Testplattform startete Git im Hauptthread, die echte App tut das unter macOS und Linux seit 350 in einem eigenen Thread. Das machte im Abschnitt mit den Worktrees 4,6 s aus. Die Testplattform nimmt jetzt denselben Weg. **Damit gelten diese Werte** (drei Läufe, `7733004f44`, noch nicht gepusht), sie ersetzen die Tabelle oben:

  | Weg, Median in ms (höchster 90-%-Wert) | In Ruhe | Unter Last | Während 12 Worktrees dazukommen |
  | --- | --- | --- | --- |
  | Projekt öffnen | 45 · 46 · 45 (59) | 46 · 46 · 44 (63) | 44 · 43 · 44 (70) |
  | Chatübersicht öffnen | 52 · 53 · 41 (60) | 41 · 51 · 53 (62) | 44 · 44 · 40 (60) |
  | Chat mit langem Verlauf öffnen | 130 · 126 · 128 (147) | 131 · 130 · 123 (140) | 130 · 129 · 124 (149) |
  | Backlog öffnen | 129 · 135 · 131 (144) | 133 · 124 · 118 (184) | 125 · 121 · 121 (154) |
  | Pull Request öffnen | 85 · 86 · 91 (451) | 108 · 124 · 106 (455) | 93 · 83 · 84 (796) |
  | Nachricht senden bis zur Antwort des Ersatzes | 479 · 474 · 476 (578) | 472 · 491 · 247 (518) | 482 · 486 · 488 (505) |
  | Rechenzeit des Hauptthreads in s | 3,4 · 3,3 · 3,3 in 14 | 3,9 · 4,0 · 3,7 in 14 | 6,6 · 7,3 · 6,8 in 17 |

  - Weiter **kein Stillstand** in allen neun Abschnitten. Der längste einzelne Weg: 2,2 s, ein Pull Request, während die Worktrees dazukamen.
  - **Behoben:** Jede Chatliste verglich jeden Chat mit jedem Worktree. Jetzt rechnet sie je Arbeitsordner einmal (`session-list.ts`). Mit Worktrees sinkt die Rechenzeit im Mittel von 7,5 auf 6,9 s, sonst ändert sich nichts Messbares.
  - **Bleibt:** Laut CPU-Profil ist der größte eigene Posten die Prüfung gesperrter Pfade (`real-places.ts`, rund 1,3 s von 8,7 s, viele Dateiabfragen je Pfad), danach das Schreiben der Chats (`fsync`, 0,6 s). Die Pfadprüfung schützt den Zugriff vom Handy; eine Änderung dort braucht ein eigenes Ticket und eine unabhängige Prüfung.
- 29.12.2026, Projektleitung: Das offene Kriterium bleibt offen und wird nicht weiter ausgebaut; der Nachweis kommt aus der Aufzeichnung am Server des Nutzers. Für `real-places.ts` bitte ein eigenes Ticket anlegen, Bau nach dem Merge mit unabhängiger Prüfung.
