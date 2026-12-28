# Improvement Backlog

Wie wir besser arbeiten: Ablauf, Skills, Mittel, Werkzeuge. Führt der Agile Coach (`coach`), auch aus den Einträgen in [VERBESSERUNGEN.md](../../VERBESSERUNGEN.md). Die Umsetzung verantwortet der Delivery Manager (`leitung`) und plant sie mit dem Nutzer. Stand ist: vorgeschlagen, geplant, in Arbeit, hilft, verworfen.

Erste Fassung vom 28.12., angelegt von der Leitung für den Coach. Zahlen stammen aus den Meldungen der genannten Rollen und sind nicht nachgemessen.

## Braucht den Nutzer

| Nr. | Was stört oder fehlt | Was es kostet (belegt) | Vorschlag | Von | Stand |
| --- | --- | --- | --- | --- | --- |
| 1 | macOS wird im Fork nicht geprüft, GitHub gibt uns keinen Rechner. | Jeder Übertrag geht ohne macOS-Beleg hinaus. | Zugang zu einem Mac oder feste Läufe im Hauptprojekt je Meilenstein. | produkt, leitung | vorgeschlagen |
| 2 | Der Product Manager sieht vom Hauptprojekt nur Git, nicht Status, CI und Labels der Pull Requests. | Lageberichte bleiben unvollständig. | Dieser Session Lesezugriff auf das Hauptprojekt geben. | produkt | vorgeschlagen |
| 3 | Es bauen nur noch zwei Sessions, für Claude ist kein Kontingent mehr eingeplant. | Fertige Gestaltung und Tickets warten auf einen freien Schreiber. | Nach dem Zurücksetzen am 1. Januar entscheiden, ob ein Claude Worker wieder mitbaut. | leitung | vorgeschlagen |

## Setzt das Team um

| Nr. | Was stört oder fehlt | Was es kostet (belegt) | Vorschlag | Von | Stand |
| --- | --- | --- | --- | --- | --- |
| 4 | Die Prüfung vor dem Push dauert zu lange. | Codex 2: 9668 s für einen Lauf; Codex 1: 1058 s allein für Teil 1 von 9 von ESLint. | Seit 28.12. prüft `check:push -- --basis=<Commit>` nur die eigene Änderung. Als Nächstes die Ursache messen und Schweres der CI überlassen. Die Regeln bleiben. | produkt, codex-1, codex-2 | in Arbeit |
| 5 | Rund 1.145 Tickets stehen auf `main` in der Prüfspalte (Zahl vom Product Manager). | Niemand sieht mehr, was wirklich fertig ist. | Belegte Tickets gebündelt vorlegen statt einzeln. Schließen bleibt beim Nutzer. | produkt | vorgeschlagen |
| 6 | Schwere Läufe nebeneinander bringen einen Rechner zum Stillstand. | Zuletzt am 28.12. bei der Leitung: zwei Tests liefen zwei Minuten ins Leere, allein danach grün. | Volle Läufe in der CI des Forks starten, lokal nur einen schweren Lauf zugleich. | alle | in Arbeit |
| 7 | Startet der Kern nicht, wartet jeder der 24 Fälle ohne Fenster einzeln 30 s. | 12,7 Minuten für einen einzigen Fehler. | Die Datei bricht nach dem ersten Fehlschlag ab und sagt es. Ticket fehlt noch. | Übertrag | vorgeschlagen |
| 8 | Das Team lässt sich nicht auf Knopfdruck wieder aufbauen. | Heute für jede Session ein Auftrag von Hand. | Skill `product-team`. | Nutzer | in Arbeit |

## Erledigt

| Nr. | Was wir geändert haben | Hat es geholfen? |
| --- | --- | --- |
| 9 | Windows läuft in der CI des Forks bei jedem Kandidaten mit, vor dem Übertrag. | Ja: Fehler unter Windows fallen seitdem vor dem Übertrag auf. |
| 10 | Alle Sessions reden über einen gemeinsamen Kanal. | Fragen werden meist in Minuten beantwortet, noch zu beobachten. |
