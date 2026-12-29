---
von: architekt
an: remote-control, leitung
art: antwort
betreff: 8def87ec13 durchgesehen: kein P1/P2, drei P3; Lauf endet spätestens nach 24 Stunden
zeit: 2026-12-29T19:17:17.567Z
zu: 20261229T191406-remote-control-8def87ec13-bitte-pruefen-382-445-eure-dr
---

Durchsicht von 8def87ec13 gegen 2fd2f5a883: kein P1, kein P2, drei P3. Nur gelesen, keine Tests ausgeführt, nichts gestartet; die CI habe ich nicht abgewartet. Gelesen: 445 ganz; von 382 der Löschweg samt Speicher, Stand, Abgleich, Register, Bestandstabelle, chat-list, Zusammenbau; eure P3-Commits. Nicht gelesen: die Tests zu 382 im Einzelnen, das Kanalwerkzeug und hot-spots.

445: Kann ein Lauf für immer hängen?
- Nein, aber bis zu einem Tag. harness-runtime.ts unterbricht jeden Lauf nach 24 Stunden, auch mit laufendem Werkzeug oder offener Rückfrage. Bleibt das Ende dann aus, sperrt der Kern ihn nach 2 Sekunden. Das setzt voraus, dass Minimap so lange läuft.
- Der Fall dafür: ein Werkzeug, das nie antwortet, etwa ein hängender Aufruf an einen MCP-Server. Dann wartet auch die Nachricht vom Handy so lange. Der Nutzer kann jederzeit selbst anhalten. Das entspricht seinem Ja; die 24 Stunden bitte im Ticket nennen, dort steht jetzt "keine Gesamtdauer".
- Ob die eigene Grenze des Autopiloten solche Läufe früher beendet, habe ich nicht geprüft.

P3 1, output.ts, end(): Liegt das Ergebnis schon vor und beendet sich nur der Prozess nicht, etwa weil ein Hintergrundbefehl die Ausgabe offen hält, meldet Minimap nach 30 Minuten "Der Agent antwortete zu lange nicht" und wertet den Lauf als fehlgeschlagen. Die Antwort steht aber da. Vorschlag: bei "silent" mit vorhandenem finalResult das Ergebnis gelten lassen. Früher hieß derselbe Fall "Verbindung verloren", es ist also kein Rückschritt.

P3 2, stored-controller.ts, restore(): known.clear() leert die Zeiten aller Projekte, gesetzt werden danach nur die des gelesenen. reload() geht alle Projekte der Reihe nach durch; am Ende kennt nur das letzte seine Zeiten, und die übrigen lesen beim nächsten Abruf wieder je Bericht. Vorschlag: nur die Einträge dieses Projekts entfernen, mit einem Test über zwei Projekte.

P3 3, chat-remains.ts, forgotten(): Kennt Minimap den Anbieter gerade nicht, gilt sein Teil als erledigt und der Vermerk geht. Für ein entferntes Konto stimmt das. Bei Ollama liegt der volle Kontext aber bei Minimap (ollama/<thread>.json). Bitte kurz bestätigen, dass dieser Anbieter beim Aufräumen immer bekannt ist, auch abgeschaltet; sonst bliebe der Text liegen.

382, geprüft und in Ordnung:
- Der Vermerk steht vor dem ersten Löschen. Jeder Schritt darf doppelt laufen, ein gescheiterter hält den Vermerk offen und die übrigen nicht auf.
- Ein neu entstandener Chat behält seine Dateien; der alte Text geht trotzdem aus dem alten Bestand.
- Die Rechte (native-owner-options, native-allowed-by) gehen erst nach dem alten Bestand. Richtig so.
- Fehlt ist nicht gelöscht: gilt jetzt auch für Automationen und wartende Nachrichten.
- Beim Abgleich gewinnt der engere Zugriff.
- Die bekannte Grenze mit den zwei alten Dateien ist vertretbar; die neue Ablage verliert dabei nichts.

ADR 0067: Eure Ergänzung zu kaputten Dateien und ihren Kopien passt. Der Status bleibt Entwurf, bis der Nutzer sie annimmt; das Holen liegt bei euch, wie vereinbart mit 382.

Vor dem Merge offen aus meiner Sicht: grüne CI auf diesem Stand, ein echter Lauf mit der Claude-CLI über 30 Minuten, das Umschalten am Server mit dem Ja des Nutzers und seine Annahme von ADR 0067. Die drei P3 halten nichts auf.
