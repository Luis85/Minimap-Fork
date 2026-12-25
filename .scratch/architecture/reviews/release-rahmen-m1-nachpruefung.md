# Nachprüfung: M1 des App-Rahmens

Geprüfter Commit: `68afc9ecd9849fea345002b5f8a559ef90aae82c` (25. Dezember 2026), der Unterschied zu `f7e1724df`. Drei neue, nur lesende Prüfer. Bilder liegen nur auf der Prüfmaschine. Frühere Urteile: [Regeln](release-rahmen-regeln.md), [Module](release-rahmen-module.md), [Dialoge](release-rahmen-dialoge.md).

## Produkt

Regeln **frei** · Module **frei** · Dialoge **frei**

Der einzige frühere Halt, NACHARBEIT-3, ist weg: Der Komponententest ist auf 68afc9ecd grün, ohne den neuen Code rot und auf dem Ausgangsstand bd8fa8bdc im selben Fall grün, das Verhalten entspricht also wieder dem Stand vor dem Umbau. Gespeicherte Daten und Verträge sind unverändert, gesetzte Haken halten der Stichprobe stand, die Entscheidungen 81 und 82 passen zum Gebauten, und alle acht Folgetickets sind da. Es bleiben drei P2 zur Buchführung, die dem Nutzer der App nicht schaden.

| Punkt | Erfüllt | Beleg |
| --- | --- | --- |
| Stand geprüft | ja | git rev-parse HEAD = 68afc9ecd9849fea345002b5f8a559ef90aae82c, Arbeitsbaum sauber. Lauf 51795536321 mit gh gelesen: headSha gleich, success, „Entwurf grün“ und beide E2E-Teile unter Linux grün. |
| NACHARBEIT-3 weg | ja | ShellTerminal.dialog-focus.test.ts ausgeführt: 2 von 2 grün. In einer Wegwerf-Kopie den neuen watch in use-shell-terminal.ts wirkungslos gemacht: Der Fall „Terminal schließen“ und „Abbrechen“ wird rot (Fokus bleibt auf dem Menüknopf). Derselbe Fall ist auf dem Ausgangsstand bd8fa8bdc grün, also kein Unterschied mehr dazu. „Umbenennen“ einer Shell setzte return-focus schon dort (ShellRenameDialog.vue unverändert); die Aussage in Ticket 74 stimmt. |
| Für sich nutzbar | ja | Der Produktcode ändert sich seit f7e1724df in acht Dateien: Fokus der Shell und Weitergabe der Zugdaten an den Composer. Beide Aufrufer des Composers reichen droppedPath herein. 9 gezielte Testdateien (197 Tests) und 21 weitere zu Dialog, Composer, Zugdaten, Feldern und Layout (251 Tests) sind grün. Die Sperre der Listen wirkt ohne spätere Stufe: Probe-Import in MainPages.vue samt neuer canvas.txt macht rahmen-liste.test.ts rot. |
| Ruhig | ja | Keine neue Anzeige, kein neuer Text, src/shared samt Katalog unverändert. menuToRelease nimmt den Fokus nur dem Menüknopf des eigenen Feldes, wenn er ihn selbst hat; der Test „nur ⋯ gibt den Fokus ab“ belegt, dass ein anderer Knopf des Feldes ihn behält. |
| Vorsichtig mit laufender Arbeit | ja | Der Diff berührt weder src/main noch das Anhängen, Beenden oder Schreiben in Sessions und Shells. Nach „Abbrechen“ läuft die Shell weiter, und die Tastatur geht nur an das Feld, das sie haben darf (fullscreen, hasKeys, nicht verdeckt). |
| Gespeicherte Daten unverändert | ja | git diff bd8fa8bdc HEAD über src/main, src/shared, src/preload, packages und fixtures ist leer. Der Test zu layout-memory ist grün. |
| Grenzen und Haken ehrlich (Stichprobe) | ja | 03: terminals.ts 291 Zeilen, session-panes.ts importiert terminals.ts, umgekehrt nicht. 04: main-view.ts 338 Zeilen. 07: kein Import von explorer/file-drag, kein let auf Modulebene. 03, 04, 19 und 20: keine entfernte expect(-Zeile gegenüber bd8fa8bdc. 17 und 18: Listen nachgezählt, 356 Importe, 13 Fachdateien, 499 Store-Importe, jede Zahl in den Ausgangslisten stimmt. 20: Tickets 28 und 66 nennen die zwei liegen gebliebenen Dateien. 73 und 75: Regel und LoadingNotice stehen in DESIGN.md, AGENTS.md und beiden Rezepten. Unbelegtes ist offen gelassen: 07 (3, 4), 17 (3, 4), 18 (1), 74 (alle). Die Grenze „Zahl und Zeile zusammen erhöhen bleibt grün“ steht in Ticket 17 und 25. |
| Entscheidungen 81 und 82 stimmig mit dem Gebauten | ja | 81: Zone in .fallowrc.frame.jsonc, drei von fünf Dateien umgezogen, sieben Fachdateien in fremden Listen (selbst nachgezählt, dieselben sieben wie in Ticket 17), Zahl in der ersten Zeile jeder Liste. Dass der Nutzer über sechs gefragt wurde, sagt der Plan offen. 82: Das Rezept ansicht-im-hauptbereich.md führt neue Seiten auf die Kern-Erweiterung und nennt die Sperre. |
| Folgetickets zu REL-69, 74 bis 76 und 80 bis 83 | ja | REL-69: app-rahmen/144. REL-74: oberflaechen-architektur/77. REL-75: app-rahmen/145. REL-76: design-systems/15. REL-80 bis 83: native-agent-sessions/113 bis 116. Alle mit Schritten oder Befund, Kriterien ohne Haken und needs-triage; die Nummern sind auf origin/main frei. Die Antwort des Nutzers zu 115 (Weg A) steht im Ticket. |

### TICKET-2 · P2 · dialoge · hält nicht auf: Haken und Belege fehlen für 07, 17, 18 und 74, obwohl Nachprüfung und CI-Lauf vorliegen

- **Stelle:** .scratch/oberflaechen-architektur/issues/74-return-focus-als-vorgabe.md (alle vier Kriterien offen), ebenso 07 (3, 4), 17 (3, 4) und 18 (1)
- **Grund:** Die Tickets sagen nichts Falsches, sie zeigen aber weniger, als belegt ist. Lauf 51795536321 enthält c1002a6df und die Behebung von NACHARBEIT-3. Beim Übertrag stehen vier Tickets von M1 außerhalb der Prüfspalte.
- **Vorschlag:** Nach dem Urteil des Reviews die Belege mit 68afc9ecd und Lauf 51795536321 eintragen und die Tickets in die Prüfspalte stellen. Bei 17 Kriterium 4 die Grenze „Zahl und Zeile zusammen erhöht“ dem Nutzer nennen, bevor der Haken kommt.
- **Frage an den Nutzer:** Genügt für Ticket 17, Kriterium 4, dass ein Eintrag mit zugleich erhöhter Zahl nur im Diff auffällt? Ausdrücklich angenommen ist nur der Tausch innerhalb einer Liste.

### REL-84 · P2 · dialoge · hält nicht auf: Der Fokus der Shell nach „Terminal schließen“ und „Abbrechen“ ist nach der Behebung laut Ticket nicht in der App gesehen

- **Stelle:** .scratch/oberflaechen-architektur/issues/74-return-focus-als-vorgabe.md, Kommentar zu NACHARBEIT-3 („In der App nicht geprüft“)
- **Grund:** Der Beleg ist ein Komponententest mit nachgebautem xterm. Er trennt alten und neuen Stand sicher (rot ohne den Code, grün auf dem Ausgangsstand), und der gleiche Weg für Sessions ist in der App gesehen. Darum kein Halt.
- **Vorschlag:** Den Weg einmal in der laufenden App mit eigenem Profil gehen, ein Zeichen tippen und das Ergebnis mit Commit in Ticket 74 festhalten.

### REL-67 · P2 · regeln · hält nicht auf: PR-Akte von #357 beschreibt weiter nur einen Plan

- **Stelle:** .minimap/pull-requests/pr-feature-app-rahmen-als-huelle-6344940.md
- **Grund:** Die Akte ist seit f7e1724df unverändert und steht auf stage refinement. Wer sie liest, erwartet keinen gebauten Code.
- **Vorschlag:** Beim Übertrag Stufe, Akte und Beschreibung nachführen (stage-pr, update-pr).

**Nicht geprüft:**

- Laufende App: Fokus und Zugwege nicht selbst bedient, nur Komponententests ausgeführt
- macOS und Windows
- Ganze Testsuite, quality:static als Ganzes, quality:change, Abdeckung und CRAP; Typen und E2E nur über den CI-Lauf 51795536321
- Abgleich mit main (#333, #378, #351, #79) samt REL-63 und REL-77, wird eigens geprüft
- Die Antworten des Nutzers zu den Entscheidungen 80 bis 82 und zu native-agent-sessions/115 im Original; gelesen sind nur Plan, Tickets und Urteil der Review-Sitzung
- Die in den Folgetickets beschriebenen Fehler selbst nicht nachgestellt

## UX

Regeln **frei** · Module **frei** · Dialoge **frei**

NACHARBEIT-3 ist auf 68afc9ecd in der laufenden App behoben: Nach ⋯ „Terminal schließen“ und Esc oder „Abbrechen“ kommt das Weitertippen in der Shell an, mit Maus und Tastatur, allein und in zwei Feldern. Session-Terminal, rechte Leiste, bestätigtes Schließen und Verweise am Composer verhalten sich richtig; zwei Fokusverluste (Shell umbenennen, neues Terminal daneben) gibt es genauso auf der Merge-Basis bd8fa8bdc, sie halten nicht auf. Die Urteile gelten nur für mein Gebiet UX; „regeln“ ändert unter src nichts Sichtbares, bei „module“ habe ich nur Composer und Ziehen geprüft.

| Punkt | Erfüllt | Beleg |
| --- | --- | --- |
| Stand geprüft | ja | git rev-parse HEAD = 68afc9ecd9849fea345002b5f8a559ef90aae82c in release-rahmen-haupt und release-rahmen-ux-dialoge. Der Unterschied zu f7e1724df ändert unter src acht Dateien des Renderers, src/shared ist unverändert. |
| Früherer Grund NACHARBEIT-3: Shell mit laufendem Programm, ⋯, „Terminal schließen“, Esc und Abbrechen | ja | Live-App, Shell mit `cat`, das jede Taste in eine Datei schreibt. Sechs Wege: Menü per Maus oder Tastatur, geschlossen mit Esc, Klick auf „Abbrechen“ oder Tastendruck auf „Abbrechen“. Jedes Mal liegt der Fokus im Terminal, und die getippte Marke steht in der Datei. Bilder 02-shell-nach-esc.png, 03-shell-rueckfrage.png. |
| Dasselbe mit zwei Shells nebeneinander | ja | Linkes und rechtes Feld im Wechsel, Maus und Tastatur, je Esc: Die Marke kommt immer in der Shell an, deren ⋯ benutzt wurde, nie in der anderen. |
| Session im Terminal: „Umbenennen …“ und „Beenden …“, dann Esc und Abbrechen | ja | Nachgebautes `claude attach`, je vier Wege (Maus und Tastatur, Esc und Abbrechen). Bei „Beenden“ lief die Session, damit die Rückfrage kommt. Alle acht Marken kamen in dieser Session an, obwohl rechts eine Shell offen war. Bild 11.png. |
| Shell nach „Terminal umbenennen“ | nein | Nach Esc, Abbrechen und Bestätigen liegt der Fokus auf ⋯, Getipptes geht verloren. Auf der Merge-Basis bd8fa8bdc in der App genauso; ShellRenameDialog.vue setzte return-focus dort schon. Kein Rückschritt, Ticket 74 nennt es offen. Siehe Befund UXD-1. |
| Shell in der rechten Leiste | ja | Dort gibt es kein ⋯; „Terminal schließen“ und „umbenennen“ kommen aus dem Baum. Nach Esc und nach Abbrechen kommt das Tippen wieder in der rechten Shell an. Das Verschieben nach rechts behält die Tastatur. Bilder 07-rechts.png, 08-beide.png. |
| Bestätigen schließt richtig und setzt den Fokus sinnvoll | ja | Rechtes oder linkes von zwei Feldern bestätigt geschlossen: Feld und Baumzeile sind weg, das übrige Terminal hat die Tastatur, die Marke kommt an. Bei der letzten Shell bleibt ein leeres Feld mit Auswahl, der Fokus liegt auf body, weil kein Ziel mehr da ist. Danach lief kein `cat` mehr. Bilder 15, 16. |
| Fokus springt nicht ungefragt ins Terminal | ja | Im Composer der rechten Leiste geschrieben, sechs Sekunden gewartet, weitergeschrieben, daneben eine offene Shell: Der Fokus blieb im Textfeld, „Hallo Welt“ steht vollständig da. Die neue Regel greift nur, wenn ⋯ des eigenen Feldes den Fokus hat (menuToRelease). |
| Verweise am Composer weiter richtig | ja | E2E-Bau dieses Commits mit dem Ersatzkonto: README.md aus dem Baum wird im Chat und im Composer der leeren rechten Leiste ein Verweis. Im Chat gesendet steht er im Journal als references [{kind: file, entry: README.md}]. Auf die Shell gezogen fügt sie den Pfad ein. Bilder 20-chat-datei.png, 21-rechts-datei.png. |
| Keine neuen Texte ohne Katalog | ja | Der Unterschied enthält in den acht Dateien keinen sichtbaren Text und keine Änderung am Katalog; auch in der App nichts Neues gesehen. |
| Berührte Komponententests | ja | Einzeln ausgeführt und grün: ShellTerminal.dialog-focus (2), TerminalPane.dialog-focus (4), terminal-focus.node (14), RightSidebarComposer (19), ModalDialog (10). |

### REL-85 · P2 · dialoge · hält nicht auf: Shell: Nach „Terminal umbenennen“ aus ⋯ bleibt die Tastatur auf dem Menüknopf

- **Stelle:** src/renderer/src/composables/use-shell-terminal.ts:100 (Beobachter nur auf editing.asking), src/renderer/src/components/dialogs/ShellRenameDialog.vue
- **Grund:** In der App gesehen nach Esc, Abbrechen und Bestätigen, mit Maus und Tastatur: Fokus auf ⋯, Getipptes geht verloren. Auf der Merge-Basis bd8fa8bdc ist es in der App genauso, also kein Rückschritt; Ticket 74 nennt es im Kommentar offen, ein eigenes Ticket habe ich nicht gefunden. Störend ist der Unterschied: Bei einer Session kehrt die Tastatur nach demselben Weg ins Terminal zurück.
- **Vorschlag:** Eigenes Bug-Ticket: Der Beobachter der Shell wertet auch dialogs.open mit kind „rename-shell“ aus, wie use-session-terminal-focus.ts es für „rename“ tut.

### REL-86 · P2 · dialoge · hält nicht auf: „Neues Terminal“ über „Daneben öffnen“ hat danach keine Tastatur

- **Stelle:** ⋯ „Session oder Terminal daneben öffnen“, dann „Neues Terminal“ und „Rechts“; verwandt mit .scratch/app-rahmen/issues/144-bug-tastatur-nach-verschieben-und-schliessen.md
- **Grund:** Das neue Feld ist als aktiv hervorgehoben, der Fokus liegt aber auf body, der erste Befehl geht verloren (zweimal gesehen, Bild 14-zwei.png). Auf der Merge-Basis bd8fa8bdc in der App genauso, also älter als das Paket. Ein Klick ins Feld hilft. Ticket 144 nennt nur Ziehen und ✕.
- **Vorschlag:** Diesen Weg in app-rahmen/144 als dritten Fall mit eigenem Kriterium aufnehmen.

**Nicht geprüft:**

- macOS und Windows; alles lief unter Linux mit Xvfb als root
- Abgleich mit main (#333, #378, #351, #79)
- Inhalt der Regellisten, Skripte und Doku aus „regeln“ und „module“; dort nur, was in der App sichtbar ist
- Ganze Testsuite und E2E-Suite, quality:change, Budget, Abdeckung; der CI-Lauf 51795536321 ist nicht selbst nachgesehen
- Verweis im Composer der rechten Leiste bis zum Senden: der Verweis entsteht, gesendet wurde nur im Chat
- Vergrößertes Feld, zweites Fenster, helles Farbschema und englische Oberfläche
- Hinweis zum Ablauf: Beim allerersten Start fand die App das echte `claude` statt des nachgebauten, weil die Startdateien im Profilordner fehlten. Offen war nur die Übersicht des Beispielordners, ich habe keine Session geöffnet und nichts eingegeben; danach lief alles mit dem Nachbau.
- Hinweis zum Ablauf: Mein eigener E2E-Probefall für die rechte Leiste endete beim zweiten Lauf rot, weil ich einen unbekannten Einstellungsschlüssel gesetzt hatte. Das ist kein Fehler der App; der erste Lauf war grün.

## Architektur

Regeln **frei** · Module **frei** · Dialoge **frei**

Aus Sicht der Architektur hält auf 68afc9ecd nichts mehr auf: NACHARBEIT-3 und V4 sind behoben, NACHARBEIT-2 im vereinbarten Umfang (Rest in Ticket 22), und TICKET-3, TICKET-4 und REL-62 sind mit eigenen Gegenproben als geschlossen bestätigt. Der Rahmen importiert 356-mal in Bereiche (unverändert, origin/main 395), seine Stores haben 499 Importeure (vorher 500), keine Liste ist gewachsen; quality:static, 24 Testdateien mit 460 Tests und „Entwurf grün“ sind in Ordnung. Offen bleiben vier P2 ohne Folgen für den Nutzer; der Abgleich mit main braucht wie angekündigt eine eigene Prüfung.

| Punkt | Erfüllt | Beleg |
| --- | --- | --- |
| Stand geprüft | ja | git rev-parse HEAD = 68afc9ecd9849fea345002b5f8a559ef90aae82c, Arbeitsbaum vor und nach der Prüfung sauber. CI-Lauf 51795536321 im Fork mit gh gelesen: headSha derselbe Commit, „Entwurf grün“ success, darin Typprüfung, fallow, Unit-Tests und zwei E2E-Teile unter Linux. |
| Importe des Rahmens in Bereiche gezählt, Listen nicht gewachsen | ja | Mit Klassen und Rechnung dieses Commits in Klonen gezählt: Commit 356 Importe aus 119 Dateien, f7e1724df 356 aus 119, Merge-Basis bd8fa8bdc 389 aus 137, origin/main 9f02c1e28 395 aus 137. Fachdateien im Ordner des Rahmens weiter 13. Die Einträge aller 20 Listen unter imports/ sind gegenüber f7e1724df gleich, dazu kam nur die Zeile „Zeilen: <n>“. |
| Importeure der Rahmen-Stores gezählt, Listen nicht gewachsen | ja | Commit 499 Importe aus 299 Dateien, f7e1724df 500 aus 299, Merge-Basis 492 aus 296, origin/main 525 aus 317. Von 33 Listen ändert sich nur sessions.txt: eine Zeile gestrichen (use-native-references nach stores/drag). Den Anstieg gegen 492 nennt der Plan jetzt mit Grund (REL-71 weg). |
| TICKET-3 weg: Zahl je Liste, parallele Umzüge | ja | Die Summe LINES gibt es nicht mehr, jede Liste führt ihre Zahl. Gegenprobe: Branch a löst CostsPage aus MainPages (costs.txt 2 auf 1), Branch b löst zwei Importe, löscht imports/browser.txt und kürzt store-importers/browser.txt. git merge-tree ohne Konflikt; a, b und der Merge je 129 von 129 Tests grün, quality:static auf dem Merge Exit 0 mit 353 von 353. |
| TICKET-4 weg: neuer Import, Tausch zwischen zwei Listen, neue Listendatei | ja | Eigene Proben im Klon. Neuer Import in SidebarHeading.vue: 2 Tests rot, quality:static Exit 1. Derselbe Import mit neuer Zeile: Test rot, Exit 1 („133 statt 132 Zeilen“). Tausch zwischen costs.txt und sessions.txt: Test rot, Exit 1. Neue Liste canvas.txt mit richtiger Zahl: 2 Tests rot, Exit 1. |
| Tausch innerhalb einer Liste | ja | Probe CostsPage gegen CostMachineDialog in costs.txt: 129 Tests grün, quality:static Exit 0. Das ist die Grenze, die Entscheidung 81 Punkt 3 ausdrücklich annimmt; docs/architecture.md nennt sie samt „Zahl und Zeile zusammen erhöht“ und „gelöschte Liste neu angelegt“. |
| REL-62 geschlossen: Wrapper unter util/ wird gemeldet | ja | Probe: util/umweg.ts mit einer Funktion, die sessionStatusWord aufruft, importiert in SidebarHeading.vue. rahmen-liste.test.ts ist rot. quality:static bleibt grün; docs/architecture.md nennt als Werkzeug den Test, und der läuft in check:push. Alle 41 neutralen Dateien der Oberfläche sind gedeckt, keine Datei ist ohne Zone, Ausnahmen sind nur main.ts und plugins/index.ts. |
| Kein Regeltest abgeschwächt (tests/lint gegen f7e1724df) | ja | Diff Zeile für Zeile gelesen, neun entfernte expect-Zeilen: zwei toBe(LINES) sind durch die Zahl je Liste ersetzt; dreimal commonIntoArea durch neutralIntoArea, das mehr Dateien prüft; zwei Proben (Import in einen Store ohne Klasse, fehlende Einträge) rechnen mit eigenen Importen bei gleicher oder strengerer Erwartung; der Vergleich an echten Listen prüft zusätzlich exit; die Sortierung liest nur own.lines. Kein skip oder only, ein skipIf nur für leere Listen. eslint.config.js, .fallowrc-Dateien, classes.json und proben.ts unverändert. Eine Lockerung bleibt bei gelöschten Listen unter store-importers/, siehe TICKET-5. |
| A21: expect-Zeilen gegen die Merge-Basis bd8fa8bdc | ja | git diff -M bd8fa8bdc HEAD -- tests: keine entfernte Zeile mit expect(, nur eine Importzeile von vitest. Zusätzlich 1777 ganze expect-Ausdrücke verglichen: zwei Abweichungen, beide in tests/unit/scripts/check-push.test.ts. Dort endet der Name des Prüfschritts jetzt mit „, App-Rahmen“, weil der Schritt zwei Regeltests mehr fährt. Das ist strenger und kein Verhalten der App. Die Regeltests des Rahmens gibt es auf main nicht, ihre Änderungen fallen nicht unter A21. tests/e2e unverändert. |
| NACHARBEIT-3 weg | ja | use-shell-terminal.ts gibt nach „Terminal schließen“ und „Abbrechen“ den Fokus vom Menüknopf an das Terminal zurück. ShellTerminal.dialog-focus.test.ts grün (2 Tests). Gegenprobe: Abgabe des Fokus entfernt, der Fall „Terminal schließen und Abbrechen“ wird rot. In der laufenden App habe ich es nicht gesehen. |
| NACHARBEIT-2 weg | ja | Im vereinbarten Umfang: Die Entscheidung steht einmal als menuToRelease in terminal/terminal-focus.ts, jede Bedingung ist getestet, Session und Shell nutzen sie. Der Zugriff über den Klassennamen .pane-more bleibt und steht in Ticket 22 für den Ansichts-Vertrag. |
| V4 weg | ja | use-native-references.ts importiert stores/drag nicht mehr. droppedPath reichen NativeChat.vue (hatte den Store schon) und RightSidebarEmpty.vue (Rahmen) herein. RightSidebarComposer.test.ts deckt den Weg der rechten Leiste, die Liste ist um die Zeile kürzer. |
| Schichten | ja | npm run quality:static Exit 0 (toter Code, Zyklen, Grenzen aller drei Konfigurationen, Duplikate). vue-tsc für tsconfig.web.json ohne Fehler, ESLint und oxfmt auf die geänderten Dateien ohne Befund. richtungen, zone-der-erweiterungen, schichten-der-oberflaeche, core-glieder, ein-weg-in-die-terminals und ordner-des-hauptprozesses grün. |
| Elf Abweichungen des Wächters | ja | Seit f7e1724df sind src/main, src/shared, packages und src/renderer/src/frame unverändert, also kein neuer Eintrag im Fenstervertrag, kein Weg am Tor vorbei, kein zweiter Schreiber, kein core-Sonderrecht, keine Einstellung, kein electron, kein Schema. Kein neuer Import des Rahmens in einen Bereich und kein neuer Importeur eines Rahmen-Stores. Keine feste Liste erweitert. |
| Keine Doppelwege | ja | Beide Ordner der Listen laufen durch eine Prüfung (compareImports und judge in scripts/lib/app-frame.mjs), das Urteil über fallow steht einmal in judgeFrameRun statt in quality.mjs. Zugdaten kommen weiter nur aus dem Store drag. menuToRelease gibt es einmal; die zwei Auslöser in Session und Shell hängen an verschiedenen Dialogen. |
| docs/architecture.md und GLOSSARY.md sagen, was gebaut ist | ja | Zielarchitektur hat eine Zeile „Rahmen als reine Hülle“ mit 356 Importen, die Zeile zu den Stores nennt session-panes und 40 Glieder (nachgezählt: 34 und 6 aus attach-turns). Der Abschnitt „Rahmen, gemeinsam, Bereich“ und die Regeltabelle beschreiben Zahl je Liste, erlaubte Namen, neutrale Dateien, Ausnahmen und Grenzen wie gebaut. Das Glossar nennt bei „Region“ den Stapel des Fensters. REL-56, 65, 66, 72 und 79 sind damit weg. |
| Berührte Tests ausgeführt | ja | 24 Testdateien, 460 Tests grün: acht Regeltests, app-frame, check-push, terminal-focus, alle Komponententests unter components/terminal, RightSidebarComposer und SessionTree.link. |

### TICKET-5 · P2 · regeln · hält nicht auf: Eine gelöschte Liste unter store-importers/ bleibt grün, vorher war sie rot

- **Stelle:** scripts/lib/app-frame.mjs, judgeStoreImporters; tests/lint/importeure-der-rahmen-stores.test.ts
- **Grund:** Selbst nachgestellt: Ordner store-importers/ gelöscht, 128 Tests grün, einer übersprungen, quality:static Exit 0. Auf f7e1724df hätten die feste Summe und der fehlende Ordner den Test rot gemacht. Die Importe werden nur gemeldet, wie Ticket 18 es für Stufe 0 vorsieht; die Grenze steht in Ticket 18, und mit der scharfen Sperre aus Ticket 25 ist der Fall rot. Ohne Wirkung für den Nutzer.
- **Vorschlag:** So lassen und in Ticket 25 beim Scharfstellen mit einer Probe für den ganzen Ordner prüfen.

### NACHARBEIT-2 · P2 · dialoge · hält nicht auf: Die Terminals holen den Menüknopf des Rahmens weiter über seinen Klassennamen

- **Stelle:** src/renderer/src/terminal/terminal-focus.ts:81
- **Grund:** Die Entscheidung liegt jetzt einmal und getestet im reinen Modul, der vereinbarte Umfang ist erfüllt. Die Kopplung über .pane-more bleibt, jetzt auch für die Shell, und keine Importliste sieht sie. Das Verhalten ist richtig, der Ansichts-Vertrag kommt erst in Stufe 1.
- **Vorschlag:** Mit Ticket 22 auflösen; dort ist die Stelle schon vermerkt.

### REL-78 · P2 · regeln · hält nicht auf: Die zwei geänderten Erwartungen in check-push.test.ts sind weiter nicht als Ausnahme von A21 vermerkt

- **Stelle:** tests/unit/scripts/check-push.test.ts:19 und :28; Ticket 17, Comments
- **Grund:** Gegen die Merge-Basis sind es die einzigen zwei geänderten von 1777 expect-Ausdrücken. Sie nennen den neuen Namen eines Prüfschritts, der strenger geworden ist. In den Tickets 16 bis 18 steht dazu nichts.
- **Vorschlag:** Einen Satz in den Kommentar von Ticket 17 schreiben, damit M6 es nicht neu klären muss.

### REL-67 · P2 · module · hält nicht auf: Die PR-Akte sagt weiter, der Pull Request ändere noch keinen Code

- **Stelle:** .minimap/pull-requests/pr-feature-app-rahmen-als-huelle-6344940.md:67
- **Grund:** Der Satz „Code ändert er noch nicht“ steht noch da, obwohl M1 gebaut ist. Das führt Leser in die Irre, ändert aber nichts an der App.
- **Vorschlag:** Die Beschreibung mit dem Übertrag nachführen (update-pr).

**Nicht geprüft:**

- Verhalten in der laufenden App, auch NACHARBEIT-3; belegt sind hier nur Code, Komponententest und Gegenprobe
- Der Abgleich mit main: nur gezählt (origin/main 9f02c1e28 mit 395 Importen und 525 Importeuren) und mit merge-tree auf Konflikte geprüft (keine); Typen und Listen des Merge-Baums nicht geprüft
- Zusammenspiel mit dem Umbau (fork/pr-369/stand): nur merge-tree, Konflikte in docs/architecture.md und docs/howto/entwicklungsbefehle.md
- quality:change, check:push als Ganzes, npm run check, Coverage und CRAP, Einstiegsbudget, probe:remove, volle Testsuite und E2E örtlich
- Typprüfung der übrigen tsconfig-Bäume örtlich; sie lief im CI-Lauf
- Windows und macOS
- Der Umweg des Rahmens über neutrale Module unter src/shared: bekannte Lücke, Folgeticket oberflaechen-architektur/78, Bestand nicht selbst nachgezählt
- Offene Haken der Tickets 07, 17, 18 und 74: nur der Stand gelesen, keine Kriterien abgenommen
