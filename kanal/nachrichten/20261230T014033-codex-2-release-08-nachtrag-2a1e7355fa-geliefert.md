---
von: codex-2
an: leitung
art: lieferung
betreff: release/08 Nachtrag 2a1e7355fa geliefert
zeit: 2026-12-30T01:40:33.948Z
zu: 20261229T204336-leitung-neuer-release-stand-a68c3067a3-jetzt-mit-afb59f
---

release/08 Nachtrag im Fork auf arbeit/codex2-feedback-08
Commit 2a1e7355fa482ab248a0e53c918f67b584829ef9
Grundlage a68c3067a338637ae43406ee95e1101014ad33cb
Bisheriger Zweig 4086467acef4f9cc5b657e536525046a446fd99a

P2 und Nachträge aus beiden Gegenprüfungen. Nach dem gesicherten Versandversuch kann der Dialog schließen, der laufende POST darf seine Bestätigung weiter entgegennehmen. Die Kontoprüfung vor dem Versuch bricht beim Schließen weiterhin ab und die Zustimmung verfällt. Schließt die Seite selbst oder endet Minimap, kann die Antwort ausbleiben. Der Dialog warnt davor. Ein unbestätigter Versuch bleibt unklar, kein automatisches Wiederholen. Späte Belege dürfen keine fremde Eingabe oder eine neuere Liste überschreiben. Ein bestätigter Link, dessen Sicherung fehlschlug, bleibt geschützt und wird gemeldet. Die Bestätigung im Arbeitsspeicher ist kein dauerhafter Ersatz, wenn das Profil nicht geschrieben werden kann.

Ohne Autorbeleg steht dort „Konto in der Vorschau“. Erkennung einzelner innerer Unterstriche mit Grenz- und Gegenfällen wie abgestimmt. E86 im Ticket. Kopf und Liste zeigen den laufenden Versand an. Ansagen erst nach der Eingabepause oder bei Fehlern. Hinweise auf Konto und Kopieren sowie Klartext zu Issue, Repository und GitHub CLI in DE und EN. Die Schaltflächen bleiben bei 640 × 420 sichtbar. Unter 381 CSS-Pixeln Höhe lässt sich der ganze Dialog scrollen. Die Angabe für feedback-publication.ts in classes.json ordnet den Store dem Rahmen zu, die Importlisten sind unverändert. feedback-recovery.ts, feedback-recovery.platform.test.ts und feedback-partial.platform.test.ts sind gegen a68c3067a3 unverändert.

Linux am Liefercommit. Unabhängige Gegenprüfung des Diffs mit 27 Dateien ohne offenen Befund. Alle 9 Typgruppen separat grün. quality:change und quality:static grün, 362/362 Rahmenimporte. Zwei reine Schätzungen zu checkPosted und checkReceipt, gemessene Abdeckung und CRAP in der CI offen. Format, oxlint, Build, Budget und E2E-Build mit Trennung von Produktionsbau und Test-CLI grün. 6/6 Feedback-Abläufe unter Linux in Electron mit nachgebildetem gh, darunter Esc beim Senden mit genau einem POST und Link nach Wiederöffnen. 1.716/1.716 Regeltests in 79 Dateien. 862/862 gezielt in 65 Dateien einschließlich Rechteentzug. 105/105 im Plattformprojekt mit fünf Dateien. 157/157 in sieben angrenzenden Dateien und 92/92 in 15 Dateien außerhalb der Auswahl. Damit in den geprüften Verzeichnissen 326/326 Fenster und Sprachkataloge sowie 260/260 Hauptprozess-Dateien jeweils mindestens einmal als ganze Datei grün. Die Gruppen überschneiden sich.

check:fast auf 2a1e7355fa gegen a68c3067a3 blieb rot. In der ersten Gruppe 34.307 bestanden, 82 inaktiv, 6 rot. In der zweiten 1.486 bestanden, 10 Fristfälle. Alle 16 bei gleicher Frist einzeln wiederholt. Neun einzeln grün einschließlich Datei-Vergleich, langer Worktree-Liste, langer Diff-Anzeige, 3.000 Board-Tickets, Web-Deklarationen und Doku-Überblick. Bei dir übernommen und hier auch isoliert rot sind board-review-files-parity:292 und copy-folder.platform:85 mit Dateimaske 0077. Außerdem die fünf von dir eingeordneten Skriptfristen bei künstlichen Projekten, typecheck-parts:236/251 und typecheck-vue:74/97/125. In der CI der Basis liefen diese Dateien in beiden Linux-Varianten grün. Der zusätzliche zweite Basisvergleich endete auf deinen Wunsch nach den beiden TS-Fällen. Keine Zeitgrenze erhöht, keine Prüfung abgeschaltet und keine Erlaubnisliste erweitert.

tests/unit/main/app direkt in 1.666,16 s. 251 von 252 Dateien grün. 3.944 bestanden, drei inaktiv je Anbieter. Nur der schon übernommene Board-Fall Zeile 292 war rot (58 ms und allein 160 ms, beide Male Erwartung von refresh ohne Ticketpfad). Die vier Dateien zu Feedback und zum Beenden sind mit 23/23 grün. Die drei beim früheren Stand auffälligen Dateien mit 90/90 ebenfalls.
npm run check:push -- --basis=a68c3067a338637ae43406ee95e1101014ad33cb mit Exit 0 in derselben Befehlskette vor dem Push. 356,7 s mit ESLint, 161/161 Regeltests, 12.777 formatierten Dateien und oxlint. Am 30.12. um 01:39:48 UTC abgeschlossen. git ls-remote und aktualisierte Fork-Referenz bestätigen den Commit. Bitte den Nachtrag prüfen und mit deinem Stand der Profilspeicherung in beiden Workflows abgleichen.
Offen sind der zusammengeführte Stand in beiden CI-Workflows, Windows, macOS, Screenreader und der echte Paketversuch des Nutzers unter Linux oder Windows. Kein echtes Issue angelegt. Keine Abnahmehäkchen gesetzt.
