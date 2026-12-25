# Freigabe: Rahmen-Module mit einer Aufgabe (03, 04, 07)

Geprüfter Commit: `f7e1724df` (25. Dezember 2026). Drei eigene, nur lesende Prüfer. Bilder liegen nur auf der Prüfmaschine. IDs mit `REL-` sind neu, die übrigen stehen in den Befunden der Review-Sitzung.

**Urteile:** Produkt frei · UX frei · Architektur nicht frei. Das Gesamturteil steht in der [Übersicht](release-uebersicht.md).

## Produkt: frei

Das Paket ordnet den Code der Oberfläche um; Bedienung, Texte und gespeicherte Daten bleiben gleich, und alle vier Ziehwege aus Ticket 07 wirken in der laufenden App (selbst gezogen am Commit f7e1724df). Kein Befund hält auf. Ein P2 ist in der laufenden App bestätigt und fällt dem Nutzer auf: Nach „Terminal schließen“ und Abbrechen liegt die Tastatur nicht mehr in der Shell; die Behebung 931bd6965 liegt auf fork/pr-357/stand, fehlt aber in diesem Commit.

| Punkt | Erfüllt | Beleg |
| --- | --- | --- |
| 1. Bringt das Paket den Plan voran (Problem, Ziel, A1) | ja | Das Platzieren von Sessions steht in stores/session-panes.ts, `closePane` im Rahmen-Store view-panes.ts, die Abfragen in frame/content-queries.ts, die Zugdaten in frame/drag-data.ts. Kein Import von explorer/file-drag mehr unter src/ und tests/ (git grep). Codezeilen mit ESLint nachgezählt: terminals.ts 291 (Ziel unter 300), main-view.ts 338 (Ziel unter 340). tests/lint/rahmen-liste.test.ts grün (53 Fälle). Die Tickets nennen selbst, dass sie 34, 27 und 63 freigeben. |
| 2. Für sich nutzbar, auch ohne spätere Stufen | ja | Build aus einer Kopie des Commits, echte Electron-App. Mit `npm run live` (eigenes Profil) gezogen: Datei aus dem Explorer an den Rand; Feld an der Kopfzeile von rechts nach links; Karte „Neues Terminal“ aus dem Popup an den Rand; Terminal aus der linken Leiste in die rechte. Alle vier wirkten. Dazu ein eigener E2E-Fall mit Session aus dem Session-Baum an den Rand und die fünf vorhandenen Fälle aus datei-neben-ein-terminal, session-daneben-oeffnen und felder-anordnen: grün. Nichts wartet auf spätere Stufen. |
| 3. Zurückhaltend gegenüber den Agenten-Werkzeugen | ja | git diff von der Merge-Basis bd8fa8bdc bis f7e1724df zeigt keine Änderung unter src/main, src/preload, src/shared und packages: keine Hooks, keine Konfiguration, keine neuen Aufrufe von CLIs. |
| 4. Vorsichtig mit laufender Arbeit | ja | Alte und neue Fassung von terminals.ts und session-panes.ts Weg für Weg verglichen: `open` prüft weiter `replaced`, `isHere` und `showElsewhere` („höchstens einmal offen“), `heldByResume` hält das Fortsetzen, `closePane` fragt weiter über `navigate`. Im E2E ging „x“ genau in die zweite Session, die erste bekam nichts; „Ein Terminal daneben läuft ohne zweiten Prozess“ ist grün. Neu verfallen Zugmarken beim Wechsel der Umgebung, das ist strenger als vorher (drag.marks.node.test.ts grün). Einschränkung beim Fokus der Shell: NACHARBEIT-3. |
| 5. Ruhig | ja | Vorlagen aller geänderten .vue-Dateien gegen die Merge-Basis verglichen: nur der Name des Stores am Klick wechselt. Keine Änderung an .css-Dateien oder am Textkatalog, keine neue Meldung. Die Bilder aus der laufenden App zeigen keinen neuen Hinweis. |
| 6. Status auch als Wort | ja | Keine Vorlage und kein Text dazu geändert (Vergleich wie bei Punkt 5). In der laufenden App stehen „frei“, „läuft“ und „open“ als Wort in Kopfzeile und Leiste. |
| 7. Brechende Änderungen in docs/breaking-changes.md | entfällt | Keine brechende Änderung gefunden, darum zu Recht kein Eintrag: Befehls-IDs, Einstellungen, Formate auf der Platte und packages/extension-api sind unverändert. Die Typen der Zugdaten (application/x-minimap-…) heißen gleich und gelten nur im Fenster. |
| 8. Grenzen und offene Kriterien ehrlich dokumentiert | ja | Alle Haken in 03, 04 und 07 sind offen. Ticket 07 nennt die vier Ziehwege, check:fast, E2E, quality:change und CI als offen und den Verfall der Marken als neues Verhalten. Ticket 03 nennt seine Abweichungen (closePane, use-reading-follow, attach-turns). Ticket 74 nennt den Fokusverlust in der Shell als offen. Veraltet ist nur ein Satz der PR-Akte (Befund PRODUKT-1). |
| 9. Gespeicherte Daten bestehender Nutzer verträglich | ja | Gegen die Merge-Basis mit origin/main keine geänderte Zeile mit localStorage, getItem oder setItem und keine Änderung an src/shared (Einstellungen, Schemas, Contents) oder src/main (Dateien im Profil). Der localStorage der laufenden App war leer. Umbenannt sind nur Pinia-Stores im Speicher; Seiten, Feldarten und Bereiche behalten ihre Namen. |

### NACHARBEIT-3 · P2 · hält nicht auf: Shell verliert die Tastatur nach „Terminal schließen“ und Abbrechen

- **Stelle:** src/renderer/src/composables/use-shell-terminal.ts (activate, paneHolds) mit src/renderer/src/components/ui/ModalDialog.vue:36
- **Grund:** In der laufenden App nachgestellt: Shell mit `sleep 300`, ⋯, „Close terminal“, Esc. Der Fokus liegt danach auf dem Knopf ⋯ statt im Terminal, Getipptes kommt nicht an. Laut Review ein Rückschritt aus Ticket 74, vorher lag der Fokus im Terminal; streng genommen ein sichtbarer Unterschied gegen A6. Hält nicht auf: Es geht nichts verloren, keine Taste landet in einem falschen Terminal, ein Klick ins Terminal behebt es, und Ticket 74 (anderes Paket) nennt es offen.
- **Vorschlag:** 931bd6965 von fork/pr-357/stand in den Kandidaten nehmen oder direkt als nächstes Paket nachziehen. Die Review-Datei nennt den Befund behoben, für diesen Commit gilt das nicht.
- **Frage an den Nutzer:** Soll der Übertrag den kleinen Fokusfehler im Shell-Feld kurz mitnehmen oder auf die fertige Behebung warten? Empfehlung: f7e1724df übertragen und die Behebung im nächsten Paket nachziehen, vor dem Merge von #357 nach main.

### V4 · P2 · hält nicht auf: Composer importiert neu den Store `drag` des Rahmens

- **Stelle:** src/renderer/src/composables/use-native-references.ts:19, :42
- **Grund:** Am Commit noch offen; b620a65c8 mit der Behebung ist kein Vorfahr von f7e1724df. Für den Nutzer ohne Wirkung; die Listen sollen nur schrumpfen, scharf wird die Sperre aber erst am Ende von Stufe 1.
- **Vorschlag:** b620a65c8 zusammen mit 931bd6965 im nächsten Paket übernehmen.

### REL-67 · P2 · hält nicht auf: PR-Akte sagt, der Pull Request ändere noch keinen Code

- **Stelle:** .minimap/pull-requests/pr-feature-app-rahmen-als-huelle-6344940.md:67
- **Grund:** Der Satz „Dieser PR hält in der Stufe `design` den Plan dazu; Code ändert er noch nicht“ stimmt mit M1 nicht mehr, auch die Stufe steht weiter auf refinement. Wer die Akte oder die Beschreibung liest, erwartet nur einen Plan.
- **Vorschlag:** Beim Übertrag Akte, Stufe und Beschreibung von #357 nachführen (stage-pr, update-pr): was gebaut ist und dass sich für Nutzer nichts ändern soll.

### REL-68 · P2 · hält nicht auf: Beleg für die vier Ziehwege fehlt im Ticket 07

- **Stelle:** .scratch/oberflaechen-architektur/issues/07-zugdaten-in-den-rahmen.md, Kriterium 3 und „Offen“
- **Grund:** Das Kriterium verlangt die vier Wege mit `npm run live`; das Ticket führt sie als offen. In dieser Prüfung sind sie am Commit mit eigenem Profil gezogen und wirken (Punkt 2), der Beleg steht aber noch nirgends im Ticket.
- **Vorschlag:** Das Ergebnis dieser Prüfung mit dem Commit f7e1724df unter „Comments“ eintragen, bevor der Haken gesetzt wird.

**Nicht geprüft:**

- macOS und Windows, besonders Ziehen und Fokus dort
- Sessions mit echtem Claude, Codex oder Gemini: geprüft mit dem nachgebauten `claude attach` der E2E-Suite und mit echten Shells
- Wechsel der Umgebung mitten in einem Zug in der laufenden App; nur die Tests zum Verfall der Marken sind gelaufen
- Unmittelbarer Vergleich des Fokusfehlers in der Shell mit dem alten Stand in der App; dass es ein Rückschritt ist, stammt aus dem Review
- check:fast, quality:change, die ganze E2E-Suite und der CI-Lauf; nur sechs betroffene Testdateien (131 Fälle grün) und E2E-Fälle aus vier Dateien selbst gefahren
- Der Stand nach dem Merge von main mit zwei neuen Importen des Rahmens in Bereiche; laut Auftrag ein eigenes Paket

## UX: frei

Der Umbau verhält sich aus Nutzersicht wie vorher: 46 gleiche Schritte in der laufenden App, auf f7e1724df und auf dem Stand vor dem Paket (9b82e546e), ergaben dieselben Felder, denselben Fokus und dieselben Tasten in den Sessions; einige Schritte endeten in beiden Läufen ohne Treffer. Die einzige Abweichung ist der bekannte Fokusverlust NACHARBEIT-3 im Terminal nach „Terminal schließen“ und Esc; er stammt aus Ticket 74, nicht aus 03, 04 oder 07. Dazu sind 52 E2E-Fälle und 202 Unit-Tests grün; es gibt kein P0, kein P1 und nichts, das aufhält.

| Punkt | Erfüllt | Beleg |
| --- | --- | --- |
| 1. Ablauf | ja | Live-App auf f7e1724df mit nachgebauten Sessions, dieselben Skripte auf 9b82e546e: szenario (23 Schritte) und szenario3 gleich, szenario2 bis auf NACHARBEIT-3 gleich. Die vier Zugwege aus Ticket 07 sind in der App gezogen: Explorer (Datei an den Rand, Datei und Ordner auf die Session, Datei auf das Terminal), Raster-Popup (Session, Neues Terminal), Seitenleiste (Session aus dem Baum, Kopf der rechten Leiste), Kopfzeile eines Feldes. Tippen vor dem Bereitsein: „sofort getippt“ kam vollständig an (03-session-frueh.png). Neuladen behält Felder und aktives Feld (neu-41). E2E-Dateien 33 von 33 (Jobs 06 und 11, Teile von 03) und 19 von 19 (Jobs 05 und 10, Teile von 02 und 07), darunter „Shell übersteht das Neuladen“ und Suche. Bilder: 04-zug-session-rand.png, 05-geteilt.png, 07-gestapelt.png, 09-datei.png, 10-zug-datei-mitte.png, 12-nach-ablage.png. |
| 2. Zustände leer, lädt, Fehler, gesperrt | ja | Lädt: 01-raster.png (fünf Schritte mit „Läuft“ und „Wartet“). Leer: „Leeres Feld“ mit vier Wegen (neu-61), Suche „Nothing matches zzzz“ (neu-suche-leer.png). Fehler: „Fortsetzen nicht möglich: …“ steht im Feld, vorher und nachher gleich (neu-65), dazu E2E „Fortsetzen nennt den Grund“. Gesperrt: Eine Session, die schon in einem Feld steht, zeigt im Popup „schon offen“ (13-popup.png); die Rückfrage bei laufendem Programm erscheint (neu-frage-shell.png). „Feld sperren“ nur am Code: dropInto prüft target.locked unverändert. |
| 3. Tastatur und Fokus | ja | Der Fokus ist nach jedem Schritt protokolliert und auf beiden Ständen gleich. „Umbenennen“ mit Esc aus ⋯ einer Session: Das nächste Zeichen kommt in dieser Session an. Popup mit Pfeiltaste, Strg+K mit Enter und Esc sowie ⋯ mit Esc wirken. Einzige Abweichung: NACHARBEIT-3 im Terminal (P2, aus Ticket 74, hält nicht auf). |
| 4. schmale Breite | ja | 760 px: neu-73 (ein Feld), neu-en-schmal-geteilt.png und neu-en-schmal-menue.png (zwei Felder, Menü ganz im Bild). Die Feldmaße bei 760 px sind auf beiden Ständen gleich (szenario3). Der Diff der Merges ändert keinen Stil. |
| 5. hell und dunkel | ja | Dunkel: alle Bilder. Die App hat keine helle Oberfläche: tokens.css:55 setzt color-scheme: dark, nur der Markdown-Leser hat helle Themen (tokens.css:237), und auch bei emuliertem hellem System bleibt der Grund rgb(17, 20, 25). Die Merges 3fbaca48e, 2c2e72ce8, c61927e6e, 3418c964c und c4d295ffc ändern unter src/ keine Farbe und keinen Stil; Hell entfällt damit am Diff. |
| 6. Texte Deutsch und Englisch nach DESIGN.md, nur aus dem Katalog | ja | git diff 9b82e546e..HEAD -- src/shared/i18n ist leer, und die Vorlagen ändern nur Aufrufe, keine Texte. Live auf Deutsch und Englisch gesehen: 13-popup.png und neu-en-popup.png, 14-menue.png und neu-en-schmal-menue.png, „Rechts öffnen“ und „Open at the bottom“. |
| 7. Status auch als Wort | ja | „frei“ und „ready“ stehen neben jedem grünen Punkt in Kopfzeile, Baum und Popup; das Terminal zeigt „offen“, die beendete Session „beendet“ (05-geteilt.png, 13-popup.png, neu-en-popup.png, neu-frage-shell.png). |
| 8. bei Befehlen: Fehlertexte, Exitcodes, Verständlichkeit | entfällt | Die Merges zu 03, 04 und 07 und die Nacharbeit 3418c964c ändern keinen Befehl; unter scripts/ ändern sie nur die Liste imports/sessions.txt. c4d295ffc ändert scripts/lib/app-frame.mjs, das gehört zu Ticket 18. |

### NACHARBEIT-3 · P2 · hält nicht auf: Terminal: Nach „Terminal schließen“ und Esc bleibt der Fokus auf ⋯, das Weitertippen geht verloren

- **Stelle:** src/renderer/src/composables/use-shell-terminal.ts:116
- **Grund:** In der laufenden App nachgestellt: Terminal mit „sleep 300“, ⋯, „Terminal schließen“, Esc. Auf f7e1724df liegt der Fokus auf dem Knopf „Weitere Aktionen“, auf 9b82e546e in der Eingabe des Terminals. Das ist die einzige Abweichung in allen verglichenen Schritten. Sie stammt aus Ticket 74, nicht aus 03, 04 oder 07. Sie hält nicht auf: Keine Taste geht in ein falsches Terminal, nichts geht verloren, ein Klick ins Terminal genügt.
- **Vorschlag:** 931bd6965 vor dem Merge von #357 nach main mitnehmen. Laut Review ist der Befund dort behoben; im geprüften Commit fehlt er.

### NACHARBEIT-2 · P2 · hält nicht auf: Das Terminal nimmt dem Knopf ⋯ des Rahmens über Klassennamen den Fokus

- **Stelle:** src/renderer/src/composables/use-session-terminal-focus.ts, watch auf dialogs.open und dialogs.question
- **Grund:** Im geprüften Commit noch offen. Für den Nutzer ohne Nachteil: „Umbenennen“ mit Esc bringt die Tastatur in die richtige Session zurück, wie vorher.
- **Vorschlag:** Mit 931bd6965 mitnehmen; den Rest beim Ansichts-Vertrag lösen.

### REL-69 · P2 · hält nicht auf: Nach dem Ziehen eines Feldes an der Kopfzeile oder nach ✕ hat das aktive Feld keine Tastatur

- **Stelle:** src/renderer/src/components/frame/LayoutPane.vue und PaneActions.vue (closePane); Ziehen über composables/use-pane-handle.ts
- **Grund:** Älter als das Paket: Auf 9b82e546e und f7e1724df liegt der Fokus nach beiden Wegen auf body, obwohl eine Session als aktives Feld gezeigt wird. Tippen geht ins Leere, bis man ins Feld klickt. Kein Rückschritt, darum kein Hindernis.
- **Vorschlag:** Eigenes Bug-Ticket: Nach dem Verschieben und Schließen bekommt das aktive Terminal die Tastatur wie nach dem Teilen.

### REL-70 · P2 · hält nicht auf: Tickets 03, 04 und 07: Haken und der Live-Beleg der vier Zugwege fehlen noch

- **Stelle:** .scratch/oberflaechen-architektur/issues/03, 04 und 07
- **Grund:** In Ticket 07 stehen „die vier Wege in der echten App“ als offen, und kein Kriterium der drei Tickets ist abgehakt. Der Beleg selbst liegt mit dieser Prüfung vor.
- **Vorschlag:** Den Vergleichslauf im Kommentar von Ticket 07 nennen und die belegten Kriterien abhaken; Läufe und CI trägt die Release-Sitzung nach.

**Nicht geprüft:**

- macOS und Windows; geprüft nur auf Linux unter Xvfb
- Echte Agenten-Sessions: Alle Sessions waren nachgebaut. Beim ersten Start fand die App das echte claude 2.1.358 und las darüber nur Version und Liste; keine Session und kein Modell wurde gestartet
- Erfolgreiche Dateiablage im Composer eines nativen Chats: Hier stand kein Anbieter bereit; die Ablage wird erkannt und mit derselben Meldung abgelehnt wie vorher
- Verfall der Zugmarken beim Wechsel der Umgebung mitten im Zug: nur durch drag.marks.node.test.ts belegt
- Ziehen von Tabs in der Tab-Leiste und Dateien von außerhalb der App; Tab-Wechsel nur über E2E
- Ablage auf ein gesperrtes Feld: nur am Code
- Zurück mit gefülltem Verlauf in der Live-App (der Knopf war dort gesperrt); über die drei E2E-Fälle „Zurück und Vor“ belegt
- Merge mit main (ddaeddabf): meldet keinen Konflikt, sein Verhalten ist nicht ausprobiert
- CI-Läufe, check:fast und quality:change

## Architektur: nicht frei

Die Architektur trägt: Der Rahmen importiert nur noch 356 statt 389 Mal aus Fachbereichen, die Sperre greift in der Gegenprobe, und alle berührten Regeltests sowie quality:static sind grün. Nicht frei ist der Commit wegen A6: Nach „Terminal schließen“ und „Abbrechen“ bleibt die Tastatur in der Shell auf dem Knopf ⋯ und das Weitertippen geht verloren, auf main nicht; ich habe das an beiden Ständen selbst nachgestellt. Die Behebung liegt mit 931bd6965 vor, auf dem Merge a32b6cfaa4 ist der zugehörige Test grün; auf diesem Stand halte ich das Paket architektonisch für freigabefähig.

| Punkt | Erfüllt | Beleg |
| --- | --- | --- |
| 1. Zielbild „reine Hülle“ näher als auf main | ja | Mit derselben Liste gezählt (readImports und frameIntoUnlisted aus tests/lint/rahmen-liste.ts, je Stand eine Kopie im Scratch): main-Merge-Stand bd8fa8bdc 389 Importe des Rahmens in Bereiche aus 137 Dateien, M1 356 aus 119 Dateien. Importe von .vue-Dateien 57 zu 56. Fachdateien im Ordner des Rahmens 16 (Zieltabelle des Plans) zu 13. main 50b7e5796 (jetzt mit #351) stünde bei 394. |
| 2a. A1 im Wortlaut: „Der Rahmen importiert keine Komponente, keinen Store, kein Composable und kein reines Modul eines Fachbereichs. Eine fallow-Regel prüft es; ein Verstoß lässt npm run check scheitern.“ | ja | An M1 gilt laut Tabelle der Belege nur die Ratsche; die Null folgt an M5 mit Ticket 63. fallow-Lauf mit .fallowrc.frame.jsonc in quality:static: „Importe des App-Rahmens in Bereiche: 356, auf den Ausgangslisten: 356“, Exit 0. Die Regel ist rot bei neuem und bei verwaistem Eintrag, siehe Punkt 5. |
| 2b. A6 im Wortlaut: „Kein sichtbarer Unterschied bis Stufe 6, außer der Gruppe ‚Immer an‘ … Gemerkte Werte lesen sich weiter … Die IDs der Bereiche und Seiten bleiben.“ | nein | Gespeichertes und IDs unverändert: src/shared, src/main, frame/pages.ts, frame/layout.ts und frame/plugin-slots.ts haben keinen Diff gegen bd8fa8bdc. Der erste Halbsatz ist verletzt: Test „Terminal schließen aus ⋯ und Abbrechen: Das Terminal hat die Tastatur“ (aus 931bd6965) ist mit dem Quelltext von main grün, mit f7e1724df rot (Fokus auf button.pane-more), mit a32b6cfaa4 grün. Siehe Befund NACHARBEIT-3. |
| 2c. A21 im Wortlaut: „In den Stufen 0 bis 5 wird gegenüber main keine expect(-Zeile in bestehenden Tests entfernt oder geändert, in Unit-Tests und E2E … Erlaubt sind Importpfade und Mocks der Listen“ | ja | Einzelheiten unter Punkt 6. |
| 3.1 Abweichung 1: fachlicher Eintrag im Fenstervertrag ohne Operation | entfällt | git diff bd8fa8bdc HEAD für src/shared, src/main, src/preload und packages ist leer. |
| 3.2 Abweichung 2: Gesicht am Tor vorbei | entfällt | Kein Diff in src/main und src/shared, kein Gesicht berührt. |
| 3.3 Abweichung 3: schreibende Operation unter control, fehlendes „nur der Mensch“ | entfällt | Kein Diff am Katalog der Operationen (src/shared leer). |
| 3.4 Abweichung 4: zweiter Schreiber in eine Session | ja | src/main unverändert; tests/lint/ein-weg-in-die-terminals.test.ts 13 von 13 grün. Im Renderer hält terminals.ts weiter Anhängen und Fortsetzen allein; attach-turns.ts wird nur von seinem Setup gerufen; terminals.once (18) und terminals-resume (6) grün. |
| 3.5 Abweichung 5: Modell-Lauf am Harness vorbei oder Eingriff in Terminal-Sessions | ja | Kein Diff im Hauptprozess, keine Hooks, keine Konfiguration. Die Änderungen am Terminal im Renderer betreffen Fokus und die hereingereichten Zugdaten. |
| 3.6 Abweichung 6: neues core-Sonderrecht | ja | Kein Diff in src/shared/plugins; in src/renderer/src/plugins ändert sich nur ein Importpfad (extension-development/index.ts:8); zone-der-erweiterungen.test.ts 46 von 46 grün. |
| 3.7 Abweichung 7: Einstellung an der Schicht vorbei | entfällt | Keine Einstellung und kein Schlüssel berührt, src/shared/settings.ts ohne Diff. |
| 3.8 Abweichung 8: electron außerhalb des Adapters, Fenster statt Umgebung | entfällt | src/main ohne Diff; grenzen.test.ts 57 von 57 grün. |
| 3.9 Abweichung 9: neuer Import des Rahmens in einen Bereich; Bereich nimmt Store des Rahmens | ja | Rahmen zu Bereich: Im Vergleich mit main kommen nur drei Zeilen neu dazu (use-recent-opens, use-sidebar-actions und drag nach session-panes.ts); sie ersetzen dieselben Importe nach terminals.ts. Bereich zu Rahmen-Store: Einziger echter Neuzugang ist use-native-references nach stores/drag.ts (V4, offen, P2). Hart gesperrt wird das nach Entscheidung 53 erst am Ende von Stufe 1, darum hält es nicht auf. |
| 3.10 Abweichung 10: neuer Wert in fester Liste oder Beitrag nach Maß | ja | CORE_RIBBON_AREAS, simplePages, PageKind, Content, PluginPaneKind und plugins/define.ts ohne Diff. |
| 3.11 Abweichung 11: still geändertes Verhalten oder Gespeichertes | nein | Keine expect(-Zeile, kein gespeicherter Name und kein Schema geändert. Das Verhalten der Shell nach einem abgebrochenen Dialog ist aber geändert (NACHARBEIT-3). Es ist im Ticket 74 vermerkt, am Commit jedoch nicht behoben. Bewusst geändert und in Ticket 07 vermerkt: Zugmarken verfallen mit dem Wechsel der Umgebung. |
| 4. Schichten | ja | quality:static Exit 0 (toter Code, Zyklen, Grenzen in drei Läufen, Duplikate). session-panes.ts importiert terminals.ts, umgekehrt nur ein Verweis im Kommentar. frame/drag-data.ts und content-queries.ts sind reine Module ohne let auf Modulebene. Zeilen ohne Kommentare und Leerzeilen: terminals.ts 391 zu 291 (Grenze 300), main-view.ts 386 zu 338 (Grenze 340), session-panes.ts 76. Mitglieder von terminals 44 zu 37. |
| 5a. Ausnahmelisten geschrumpft statt gewachsen | ja | Rahmen zu Bereich: 381 Zeilen bei der Anlage (d92b42776), 352 nach Tickets 19 und 20, 370 durch Entscheidung 79 des Nutzers (bisher ungezählter Bestand), 369 am Commit. Kein Bauticket hat netto Zeilen ergänzt; die eine zusätzliche Zeile aus dem Merge von 03 (V3) ist mit der Nacharbeit wieder weg. Die Liste der Importeure entstand mit 500 Zeilen und steht auf 500. |
| 5b. Kein Regeltest abgeschwächt | ja | Bestehende Regeltests ohne Diff; tests/lint/proben.ts bekam nur einen wahlfreien dritten Parameter. RULE_TESTS wuchs von vier auf sechs. Kein it, describe oder test entfernt. ESLint-Konfiguration, .fallowrc.jsonc und .fallowrc.main.jsonc unverändert. |
| 5c. Gegenprobe in einer Kopie | ja | Import von stores/inbox in SplitDivider.vue ohne Zeile: rahmen-liste.test.ts rot (11 Fälle) mit Datei und Ziel, quality:static Exit 1 mit derselben Meldung. Mit ergänzter Zeile: rot („expected 370 to be 369“). Mit gestrichener Zeile: rot. import() auf CostsPage.vue und ein Typ-Reexport aus src/shared/session: rot. |
| 6. A21: Diff der Tests gegen den Merge-Stand von main | ja | git diff -M40 bd8fa8bdc HEAD -- tests: einzige entfernte Zeile mit „expect“ ist ein Vitest-Import. Kein Test gelöscht, sechs umgezogen (83 bis 99 % gleich), tests/e2e ohne Diff. Sonst nur Importpfade, der Name des Stores (terminals zu session-panes beziehungsweise view-panes), Zugfunktionen über marks und Typen. Eine Ausnahme: check-push.test.ts:19 und :28 erwarten den neuen Namen des Prüfschritts („…, App-Rahmen“). Das ist ein Wert innerhalb von expect, aber keine expect(-Zeile, betrifft nur das Werkzeug und folgt aus der gewollten Aufnahme der zwei Regeltests (B1). |
| 7. Keine Doppelwege | ja | Kein Import der alten Module (explorer/file-drag, sessions/split-view, explorer/fuzzy, terminal/alt-alone, frame/checkout-parts) in src und tests. Kein Aufruf der verschobenen Wege über terminals mehr, auch nicht in den Merge-Bäumen mit main und Umbau. contentFor nutzt sessionContent; closePane steht einmal in view-panes.ts. Der Fokus aus ⋯ ist am Commit nur für Sessions gelöst, siehe NACHARBEIT-2 und 3. |
| 8. Zusammenspiel mit dem Umbau | ja | git merge-tree mit fork/pr-369/stand (f8775a86c): Konflikte nur in docs/architecture.md und docs/howto/entwicklungsbefehle.md, beide nach „Geteilte Dateien“ im Rahmen-Branch zu lösen. Im gemergten Baum unverändert 356 und 500 Importe, der Umbau bringt also keinen neuen (Regel 1). stored-layout.ts und define.ts fasst dieser Commit nicht an. Kein ADR neu, damit keine Nummer belegt. |
| 9. docs/architecture.md, Glossar und ADRs sagen, was gebaut ist | ja | docs/architecture.md:410 (Klassen, Zone, beide Listen, Sperre), :464 (session-panes, content-queries), :470, :492 und :522 (dritter fallow-Lauf) stimmen mit dem Code überein, V2 ist behoben. Glossar „Ansicht“ und „Region“ stehen ausdrücklich als „noch nicht gebaut“; bei „Region“ fehlt der Stapel des Fensters (P2 unten). Der ADR zum Rahmen ist Ticket 14 und folgt vor Stufe 1; adr-nummern.test.ts 11 von 11 grün. |
| Regeltests und quality:static ausgeführt | ja | Neun Dateien unter tests/lint, 213 von 213 grün: rahmen-liste, importeure-der-rahmen-stores, adr-nummern, plugin-removal-list, typenpaket, feste-texte, grenzen, zone-der-erweiterungen, ein-weg-in-die-terminals. quality:static Exit 0. Dazu neun Unit-Testdateien der berührten Module, 199 von 199 grün. |
| Qualitätsmerkmale nach review-quality-attributes | nein | Bedienung nicht erfüllt (Fokus der Shell, NACHARBEIT-3). Wartbarkeit erfüllt (Punkte 4, 5, 7). Zuverlässigkeit erfüllt für einen Schreiber je Session (3.4). Datensicherheit und Verträglichkeit: nichts Gespeichertes und keine fremde Konfiguration berührt. Sicherheit erfüllt: Zugdaten tragen weiter nur eine zufällige Marke, die jetzt mit der Umgebung verfällt (drag-data 26, drag.marks 3 Tests grün), keine neue Abhängigkeit. Leistung nicht selbst gemessen. |

### NACHARBEIT-3 · P2 · hält auf: Shell verliert nach „Terminal schließen“ und „Abbrechen“ die Tastatur, auf main nicht (A6 verletzt)

- **Stelle:** src/renderer/src/composables/use-shell-terminal.ts (paneHolds über .shell-pane); Ursache in src/renderer/src/components/ui/ModalDialog.vue (Vorgabe aus Ticket 74)
- **Grund:** Selbst nachgestellt mit dem Test aus 931bd6965 in Kopien: mit dem Quelltext von bd8fa8bdc grün, mit f7e1724df rot (Fokus bleibt auf button.pane-more, das Terminal wird nicht fokussiert), mit a32b6cfaa4 grün. A6 ist eine Muss-Anforderung und erlaubt keinen sichtbaren Unterschied. Der Nutzer kann es nicht hinnehmen, weil das Getippte in einem laufenden Terminal ohne Hinweis verloren geht. Ticket 74 bestätigt den Rückschritt selbst und verlangt die Behebung vor der Prüfspalte.
- **Vorschlag:** 931bd6965 aufnehmen, am einfachsten mit dem Merge a32b6cfaa4 als neuem Kandidaten; er enthält auch V4 (b620a65c8). Sein Diff gegen f7e1724df umfasst 16 Dateien. Darauf format:check, Regeltests und die betroffenen Tests wiederholen.

### NACHARBEIT-2 · P2 · hält nicht auf: Terminal greift über Klassennamen auf einen Knopf des Rahmens zu, Entscheidung steht im watch

- **Stelle:** src/renderer/src/composables/use-session-terminal-focus.ts:82-92
- **Grund:** Am Commit offen. Ein Bereich steuert ein Element des Rahmens über das DOM, das weder die Importliste noch fallow sieht. Heute kein falsches Verhalten; der Ansichts-Vertrag (A8) kommt erst mit Stufe 1.
- **Vorschlag:** Mit 931bd6965 liegt die Entscheidung als menuToRelease im reinen Modul; der Rest gehört in Ticket 22.

### V4 · P2 · hält nicht auf: Ein Bereich importiert neu den Store drag des Rahmens

- **Stelle:** src/renderer/src/composables/use-native-references.ts:19
- **Grund:** Am Commit offen. Gegen Abweichung 9 und A17; scharf wird die Sperre nach Entscheidung 53 erst am Ende von Stufe 1.
- **Vorschlag:** b620a65c8 aufnehmen; danach stehen 499 statt 500 Importe auf der Liste.

### REL-71 · P2 · hält nicht auf: Importe von Bereichen in Rahmen-Stores sind gegenüber main gestiegen, der Plan sagt „nur weniger“

- **Stelle:** .scratch/oberflaechen-architektur/specs/app-rahmen-als-huelle.md, Zieltabelle, Zeile zu A17; scripts/quality/app-frame/store-importers/
- **Grund:** Mit derselben Rechnung gezählt: 492 Importe auf bd8fa8bdc, 500 an M1. Die acht neuen kommen aus der Teilung in Ticket 03 (use-reading-follow 2, attach-turns 1, session-panes 3, session-menu 1) und aus V4 (1). Die Liste wurde erst danach angelegt, darum fällt es keinem Test auf. Sieben davon sind Folge der gewollten Teilung und keine neue fachliche Abhängigkeit; kein Kriterium ist verfehlt.
- **Vorschlag:** In der Zieltabelle den Wert auf main (492) und den Grund des Anstiegs nennen, damit die Messung ab Stufe 1 nicht bei einem erhöhten Ausgangswert beginnt.

### REL-72 · P2 · hält nicht auf: Glossar „Region“ nennt den Stapel des Fensters nicht

- **Stelle:** GLOSSARY.md, Eintrag „Region“ (ab Zeile 788)
- **Grund:** A2 und Entscheidung 66 führen den Stapel des Fensters als eigene Region, nur für Kern-Erweiterungen. Das Glossar nennt eine geschlossene Menge ohne ihn. Der Eintrag ist als „noch nicht gebaut“ gekennzeichnet und A2 wird erst an M5 belegt, darum ohne heutige Wirkung.
- **Vorschlag:** „Stapel des Fensters (nur Kern-Erweiterungen, nur die Freigabe-Anfragen)“ ergänzen.

### REL-73 · P2 · hält nicht auf: main bringt inzwischen fünf neue Importe des Rahmens in Bereiche, nicht zwei

- **Stelle:** Merge mit origin/main 50b7e5796: components/frame/OperationStack.vue (2), components/frame/SidebarWorkflowList.vue (1), composables/use-environment-followers.ts (1), frame/plugin-slots.ts (1)
- **Grund:** #351 liegt jetzt auch in main. Der Merge ist weiter konfliktfrei, der Rahmen stünde aber bei 361 statt 356 Importen, und die Listen der Importeure wären um 14 Zeilen zu kurz, dazu eine verwaiste (use-autopilot-switch nach notices). Beide Regeltests werden damit rot. Kein Mangel dieses Commits.
- **Vorschlag:** Das eigene Paket für den Abgleich gegen 50b7e5796 zählen, nicht gegen ddaeddabf. OperationStack gehört zu Ticket 72, plugin-slots zu Ticket 62.

**Nicht geprüft:**

- Ticket 07, Kriterium 3: Die vier Wege des Ziehens in der echten App sind im Ticket als „Offen“ vermerkt, auch auf a32b6cfaa4. Der Beleg fehlt; Produkt- und UX-Prüfung müssen ihn einfordern.
- Rückschritt der Shell nur im Komponententest nachgestellt, nicht in der laufenden App.
- check:fast, quality:change, Build, Budget des Einstiegs, Typprüfung und E2E nicht selbst gefahren. Die Ergebnisse in lokale-pruefungen-rahmen.md gelten für c4d295ffc und sind nur gelesen.
- Typprüfung und Unit-Tests der Merge-Bäume mit main und mit dem Umbau: nur Importe, alte Pfade und verschobene Aufrufe gezählt.
- a32b6cfaa4 ist nur mit vier Testdateien geprüft (72 von 72 grün), nicht als Ganzes.
- macOS und Windows.

## Nachprüfung: Zugwege zum Composer (Ticket 07, Kriterium 3)

Geprüfter Commit: `cda558bcae357a6b1881dd0e9326dac73be41795`, ein weiterer eigener Prüfer. E2E-Bau mit nachgebautem Anbieter, echte Mausereignisse unter X11, nicht die Dev-App. Mit denselben Zügen auf `f7e1724df` verglichen: gleiches Ergebnis, also kein Rückschritt durch `c1002a6df`.

| Weg | Ergebnis |
| --- | --- |
| Datei aus dem Explorer auf den Composer eines Chats | wirkt: Verweis richtig, nur einmal, geht mit der Nachricht mit |
| Datei auf den Composer der leeren rechten Leiste | wirkt: Verweis richtig, nach dem Senden steht der Chat mit den Bezügen in der Leiste |
| Datei auf die freie Fläche der leeren rechten Leiste | keine Wirkung, auch vorher nicht: `RightSidebarDrop.vue` nimmt nur Sessions und Shells |
| Abbruch mit Esc oder Loslassen daneben | keine Marke bleibt stehen |

Neue Befunde, alle P2, alle schon auf `f7e1724df`, keiner hält auf:

- **REL-80:** Ein Ordner auf dem Composer wird abgelehnt, die Meldung gibt aber der Laufzeit die Schuld („Diese Eingabe ist bei der verbundenen Laufzeit nicht verfügbar.“). Stelle: `use-native-references.ts`, `explorerFile`. Vorschlag: eigener Satz, dass nur Dateien gehen.
- **REL-81:** Der Composer zeigt beim Ziehen keine Zielmarke (`NativeComposer.vue:158`). Vorschlag: dieselbe Marke wie an den Feldern.
- **REL-82:** Über dem aktiven Chat sind die Randzonen des Feldes verdeckt (`z-index` 21 gegen 20 in `PaneDropZones.vue`); nur der äußere Rand wirkt. Ob gewollt, ist offen.
- **REL-83:** In der schmalen rechten Leiste ragt die Auswahl für den Aufwand aus dem Composer in die Statuszeile.

Nicht geprüft: macOS, Windows, zwei Felder nebeneinander.
