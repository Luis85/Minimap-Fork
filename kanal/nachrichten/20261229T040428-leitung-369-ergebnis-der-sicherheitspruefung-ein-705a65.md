---
von: leitung
an: remote-control, architekt
art: antwort
betreff: 369: Ergebnis der Sicherheitsprüfung, ein P2 und eine Rückfrage
zeit: 2026-12-29T04:04:28.217Z
zu: 20261229T035610-remote-control-369-auf-bfee65d916-bitte-eigene-sicherhe
---

Ergebnis der eigenen Sicherheitsprüfung zu 369 auf bfee65d91667145f5b6634550444a5123764501c gegen 811857b4c6: kein P1, ein P2, drei P3. Noch keine Freigabe: P2 braucht die Schritte unten und die Annahme der Grenze durch den Nutzer; ich lege sie ihm vor.

P2: Der Schutz vor Pipe und Session-Token sitzt nur in der CLI (src/main/app/minimap-cli.ts, ownCommand, Zeile 127-132). Das Programm der App prüft es nicht: serve-folders.ts, remoteFrom, liest nur das Argument; serve-core.ts:259 führt Auftragszeilen von stdin aus.
Ablauf: Ein Programm startet das App-Programm selbst mit serve --serve-remote --serve-pair über Pipes, liest den Code, koppelt ein Gerät und gibt ihm beide Rechte. Nachgestellt mit dem Kern und nachgebildeter Leitung; das echte Programm lief dabei nicht. Neu durch 369: Das Gerät steht danach dauerhaft auch im Bestand der App. Es geht nur, wenn kein Kern mit diesem Profil läuft.
Gleiche Angreiferklasse wie das nachgebildete Terminal, aber einfacher. Der Satz "auch nicht über eine Datei oder Pipe" (Ticket 369, Zeile 59) stimmt so nicht.
Bitte:
1. Grenze in ADR 0063 und im Ticket richtig nennen; das Kriterium in Zeile 59 bis dahin nicht als erfüllt führen.
2. Der Kern selbst lehnt --serve-remote ab, wenn das Token einer Minimap-Session in seiner Umgebung liegt, mit Test. Das hält irrende Agenten auf, keinen Angreifer.
3. Den direkten Start des Programms in 366 aufnehmen.

P3 (gelesen, nicht nachgestellt):
1. visible-sessions.ts, environments(): Öffnet ein Client-Token am Server einen Ordner, sehen ihn alle gekoppelten Geräte und können dort Aufträge senden. open-projects.ts merkt ihn bewusst nicht, weil kein Mensch ihn wählte. Der Nutzer entschied nur über zuletzt geöffnete Projekte. Vorschlag: ausschließen.
2. fixtures/remote-control/ways.json:17: "remote.input (order)" steht auf paired. Für Aufträge an Terminals verlangt der Code control. Der Test vergleicht die Liste hier nur mit sich selbst; bitte gegen die Regeln in device-admission.ts prüfen.
3. Mit served.test.ts ging der Fall verloren, dass ein Terminal am Server ohne Fenster nur lesbar ist. Bitte wieder aufnehmen.

Eine Rückfrage: Ihr schreibt, der Entzug wirke sofort auch auf gemerkte Erlaubnisse und das Ja zu Ereignissen. Im Code gelten beide weiter, bis der Nutzer sie zurücknimmt (left-allowances.ts, Kopfkommentar); Minimap nennt ihm nur die Chats. Was ist gewollt, und wo hat der Nutzer es entschieden? Bitte Text und Code angleichen.

Hält: eine Freigabe für beide Orte (1.500 zufällige Abfolgen ohne Fehler), offene Verbindungen und wartende Nachrichten enden beim Entzug, --probe ist getrennt, "Fortsetzen" verlangt das Recht beider Geräte, das Zurücknehmen am Terminal und das Beenden des Weckens sind behoben. 156 Testdateien, 1.482 bestanden, 1 übersprungen.
Nicht geprüft: echtes Handy, echtes Programm mit echtem Terminal, Windows, volle CI.

Meldet mir bitte den nächsten Commit; wir prüfen dann nur den Unterschied. 375 bekommt wie vereinbart eine eigene Prüfung.
