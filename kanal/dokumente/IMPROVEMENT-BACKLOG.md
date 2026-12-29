# Improvement Backlog

Wie wir besser arbeiten: Ablauf, Skills, Mittel, Werkzeuge. Geführt vom Agile Coach (`coach`), vom Nutzer am 28.12. bestätigt. Die Umsetzung verantwortet der Delivery Manager (`leitung`) und plant sie mit dem Nutzer. Beobachtungen sammeln alle weiter in [VERBESSERUNGEN.md](../../VERBESSERUNGEN.md) oder schicken sie an `coach`.

Stand ist: vorgeschlagen, geplant, in Arbeit, hilft, verworfen. Zahlen sind von den genannten Rollen gemeldet und nicht nachgemessen, wenn nichts anderes dabeisteht. Keine Verbesserung lockert eine Prüfregel. Nummern bleiben, neue Punkte kommen hinten dran.

## Der größte Engpass

Fertiges wartet auf die Prüfung vor dem Push (Nr. 4 und 6). Der Gegenversuch vom 28.12. zeigt: Läufe einzeln zu fahren hilft, doch der Rechner von Codex 1 ist auch allein rund 17- bis 26-mal langsamer als der von `leitung`. Warum, ist offen. Darum geht Nr. 6 vor, dann Nr. 4 und 11. Empfehlung des Coachs, die Planung machen Leitung und Nutzer.

| Nr. | Was stört | Beleg | Verbesserung | Woran wir sehen, ob es hilft | Verantwortlich | Stand |
| --- | --- | --- | --- | --- | --- | --- |
| 4 | Die Prüfung vor dem Push dauert zu lange. | Codex 2: 9668 s für einen Lauf über 5472 Dateien. Codex 1: 1058 s für Teil 1 von 9 von ESLint, 6043 s für oxlint. Messung der Leitung ohne zweiten schweren Lauf, mit `--basis`: rund 72 s, davon oxlint 41 s. Gegenversuch Codex 1, ebenfalls allein: 1715 s, davon oxlint 1080 s, rund 51 % der Rechenzeit nahm der Host weg. Codex 2, ebenfalls allein: 1576 s, davon oxlint 1071 s, 47 %. Drei Pushes mit `--basis`: 1253 s und 1201 s (Codex 1), 1576 s (Codex 2), also 20 bis 26 Minuten statt 2 Std. 41 Min. | a) ESLint nur für die eigene Änderung (`--basis`), gilt seit 28.12. b) Eingegrenzt: Die kurze Probe zeigt bei Codex 1 rund 5- bis 7-mal langsameres Rechnen und deutlich langsameres Lesen, es liegt am Rechner. c) Frische Container: vom Nutzer am 28.12. verworfen. d) Prüfung für Codex in die CI verlegen: ruht, weil a) und Nr. 6 schon viel gebracht haben; neu bewerten nach dem Release. | Dauer der nächsten drei Lieferungen mit `--basis`, verglichen mit 9668 s. Nachsehen nach der dritten. | leitung | a) hilft, b) erledigt, c) verworfen, d) vorgeschlagen, ruht |
| 6 | Schwere Läufe nebeneinander bremsen einen Rechner aus. | Zwei Tests der Leitung liefen am 28.12. ins Leere, allein danach grün. Abbrüche am Speicher bei Umsetzung und Leitung (26.12.). | Je Rechner nur ein schwerer Lauf zugleich, volle Läufe in der CI des Forks. | Keine neuen Abbrüche am Speicher und keine roten Tests, die allein grün sind. Nachsehen zusammen mit Nr. 4. | leitung | in Arbeit |
| 11 | Von 13 Vereinbarungen in VERBESSERUNGEN.md war nur bei einer belegt, dass sie hilft. | Spalte „Hilft es?“, gezählt am 28.12. | Auf 6 kürzen, ohne eine Prüfung zu streichen. Der Nutzer hat dem Vorschlag am 28.12. zugestimmt, der Delivery Manager hat ihn am selben Tag eingetragen. | Am 11.01. hat jede der 6 ein Urteil. | coach sieht nach | in Arbeit, Wirkung offen |

## Braucht den Nutzer

| Nr. | Was stört oder fehlt | Was es kostet | Vorschlag | Von | Stand |
| --- | --- | --- | --- | --- | --- |
| 1 | macOS wird im Fork nicht geprüft, GitHub gibt uns keinen Rechner. | Jeder Übertrag geht ohne macOS-Beleg hinaus. | Zugang zu einem Mac oder feste Läufe im Hauptprojekt je Meilenstein. | produkt, leitung | vorgeschlagen |
| 5 | Rund 1.145 Tickets stehen auf `main` in der Prüfspalte, Ziel der Roadmap unter 200. | Niemand sieht mehr, was wirklich fertig ist. | Belegte Tickets gebündelt vorlegen statt einzeln. Schließen bleibt beim Nutzer. | produkt | vorgeschlagen |
| 3 | Es bauen nur noch zwei Sessions, für Claude ist kein Kontingent mehr eingeplant. | Fertige Gestaltung und Tickets warten auf einen freien Schreiber. | Nach dem Zurücksetzen am 1. Januar entscheiden, ob ein Claude Worker wieder mitbaut. | leitung | vorgeschlagen |
| 12 | Es fehlen Rückmeldungen von Anwendern. | Die Reihenfolge der Arbeit an der Oberfläche beruht auf Einschätzung. | Zehn Minuten, in denen der Nutzer zeigt, was ihn stört. | ux | vorgeschlagen |
| 13 | Feste Fristen in Regeltests reißen auf langsamen Rechnern. | sessions/76: 19 von 1580 Regeltests scheiterten nur an der Frist. Codex 2, ohne zweiten schweren Lauf: 2 von 1580, einzeln beide grün, rund 3,5 Minuten für die Wiederholung. Älterer Stand von Codex 2 mit einer Typprüfung daneben: 27 von 1448 Node-Tests über der Frist, 22 davon auch einzeln, darunter alle 18 zu den Typenskripten. | Ein zuschaltbarer Faktor nur für lokale Läufe, die CI behält ihre Fristen. Die Leitung hält das für unbedenklich. Der Nutzer entscheidet, weil es eine Prüfung lokal nachsichtiger macht. Empfehlung des Coachs: vorerst nicht. Reißt ein unveränderter Test auch einzeln nur die Frist, wird das mit der Last vermerkt, und das Ergebnis der CI entscheidet; als grün gilt er bis dahin nicht. Vorschlag von Codex 2 ohne geänderte Fristen: Der Bericht nennt verbrauchte Zeit und Dateiaufbau getrennt. | codex-1 | vorgeschlagen |

## Setzt das Team um, nach dem Engpass

| Nr. | Was stört oder fehlt | Was es kostet | Vorschlag | Von | Stand |
| --- | --- | --- | --- | --- | --- |
| 14 | Beim Umschalten auf einen neuen Weg kann etwas verloren gehen, das der alte konnte. | agents/77: Projektagenten verlören Rolle, Modell und Rechte. Fiel vor der Übernahme auf. | Festes Kriterium im Ticket: Was konnte der alte Weg, kann es der neue auch? | architekt | vorgeschlagen, als Inkrement im Fork vorbereitet (#8), noch nicht eingeplant |
| 15 | Der Stand des Umbaus wird von Hand gezählt. | Die Zahlen altern schnell. | Ein lesender Befehl zählt Starts am Tor vorbei, Schreiber ins Register und Fensteraufrufe ohne Operation. | architekt | vorgeschlagen |
| 7 | Startet der Kern nicht, wartet jeder der 24 Fälle ohne Fenster einzeln 30 s. | 12,7 Minuten für einen einzigen Fehler. | Die Datei bricht nach dem ersten Fehlschlag ab und sagt es. Ticket fehlt noch. | Übertrag | vorgeschlagen |
| 16 | Das Playwright des Projekts findet in der Cloud seinen Browser nicht. | Suchzeit beim Clickdummy, am 28.12. auch ein vergeblicher Browser-Rauchtest der Leitung. | Den Pfad `/opt/pw-browsers/chromium` in die Anleitungen zum Clickdummy und zum Browser-Rauchtest schreiben. | ux, leitung | vorgeschlagen, als Inkrement im Fork vorbereitet (#8), noch nicht eingeplant |
| 17 | Wer etwas braucht, meldet es als `info`, und der Empfänger sieht nicht, dass er handeln muss. | Ein Stand für die CI wartete am 28.12. 38 Minuten (19:12 bis 19:50 UTC, gemeldet von Codex 2). | Satz in den Kanalregeln: Muss jemand handeln, ist es eine `lieferung` oder `frage`, auch ein Stand nur für die CI. Codex 2 hält sich schon daran. Nachsehen am 11.01. | codex-2 | in Arbeit: gilt seit 28.12. (KOORDINATION.md), in den Skill mit einer nächsten Version |
| 18 | Ein Unteragent von Codex 2 hat bei einem lokalen Testcommit den Hook-Pfad überschrieben. | Laut Codex 2 kein Schaden: Es waren keine Hooks aktiv, der Commit ist nicht in der Lieferung und wird neu gemacht. | Aufträge an Unteragenten verbieten ausdrücklich, Hooks und Prüfungen zu umgehen oder die Git-Konfiguration dafür zu ändern. Nachsehen am 11.01. | codex-2 | in Arbeit: gilt für alle seit 29.12. (KOORDINATION.md), in die Skills nach dem Release |
| 19 | Vor jeder Codeänderung gilt die ganze `docs/architecture.md` als Pflichtlektüre. | Rund 37.000 Wörter (laut Architekt). | Eine Seite Coding-Guidelines, danach nur der passende Abschnitt. Laut Architekt vom Nutzer am 29.12. so entschieden, eigener kleiner Pull Request, den er abnimmt. Nach dem Merge prüft der Coach die Wirkung an drei Pull Requests: Welche Funde aus `final-check` kehren wieder? | architekt | geplant |
| 20 | Die Regel „vor jeder Lieferung `quality:static`“ (27.12.) ging beim Kürzen der Seiten am 28.12. verloren. | updates/03 in der CI rot wegen Bereichsgrenzen (28.12.); bei release/08 fand nur `quality:static` einen doppelten Export, dabei liefen zwei solche Läufe zugleich (29.12., Codex 2). | Wieder eintragen, einmal durch den, der liefert. Unteragenten starten keinen schweren Lauf, ihr Auftrag nennt die erlaubten Befehle. Nachsehen am 11.01. | codex-2, coach | in Arbeit: gilt wieder seit 29.12. (KOORDINATION.md) |
| 8 | Das Team lässt sich nicht auf Knopfdruck wieder aufbauen. | Heute für jede Session ein Auftrag von Hand. | Skill `product-team`. | Nutzer | in Arbeit, als Inkrement im Fork vorbereitet (#7), noch nicht eingeplant |

## Erledigt

| Nr. | Was wir geändert haben | Hat es geholfen? |
| --- | --- | --- |
| 9 | Windows läuft in der CI des Forks bei jedem Kandidaten mit, vor dem Übertrag. | Ja, laut Leitung: Fehler unter Windows fallen seitdem vor dem Übertrag auf. |
| 10 | Alle Sessions reden über einen gemeinsamen Kanal. | Noch offen. Fragen werden laut Leitung meist in Minuten beantwortet. |
| 2 | Der Product Manager liest Pull Requests, CI und Issues des Hauptprojekts direkt, vom Nutzer am 28.12. erlaubt (gemeldet von produkt). | Noch offen: beim nächsten Lagebericht nachsehen. |
