# Belege zu Meilenstein M1: App-Rahmen (#357)

Stand: `f7e1724df0ce7358b2234a7c0308b0306aaebf17`, 25. Dezember 2026. `main` des Forks (`bd8fa8bdc`) ist ganz enthalten. Das neuere `main` des Hauptprojekts (#333, #378) ist es nicht; es kommt als eigenes Paket, danach ist R-A21 neu zu zählen.

| Anforderung | Soll an M1 | Ist | Gegenprobe |
| --- | --- | --- | --- |
| R-A13 | Test der Liste für Rahmen und gemeinsam (Ticket 16) | `tests/lint/rahmen-liste.test.ts`, 53 Fälle grün | Rot bei: gelistete Datei fehlt; gemeinsame Datei importiert einen Bereich (statisch, nur mit Wirkung, dynamisch); Rahmen importiert etwas, das nicht gelistet ist |
| R-A1, Ratsche | Erlaubnisliste, fallow, Zahl nur kleiner (Tickets 17, 19, 20) | 369 Zeilen, `LINES = 369`: 356 Importe und 13 Fachdateien im Ordner des Rahmens. Das ist die Ausgangszahl für M2 | Rot bei verwaister Zeile und bei gestrichener Zeile mit bestehendem Import; `quality:static` rot bei einem neuen Import aus `frame/` in einen Bereich |
| R-A17 | Listen der Importeure (Ticket 18) | 500 Zeilen, `LINES = 500`, 16 Fälle grün. Ausgangszahl für M2 | Rot bei verwaistem Eintrag. Ein neuer Importeur wird genannt und bleibt grün, wie bis Ticket 25 vorgesehen |
| R-A21 | keine entfernte oder geänderte `expect(`-Zeile gegenüber `main` | 0. Ohne Erkennung von Umbenennungen stehen 149 Zeilen als entfernt, alle 149 stehen wortgleich in der umgezogenen Datei | Zählung, kein Regeltest |

**Wie sich die Zahlen entwickelt haben:** Ticket 17 legte die Liste mit 352 Zeilen an, seit `4205de118` sind es 369. Der Zuwachs kommt aus Entscheidung 79 und aus Importen, die der erste Stand übersehen hatte (B1, B2), nicht aus neuen Abhängigkeiten.

**`npm run wertstrom:spur`:** Exit 0. 21 von 21 Anforderungen haben ein Ticket. Kein Kriterium trägt einen Haken mit Beleg (0 von 260), auch nicht in den Tickets 16 bis 20. G1 und G4 sind erfüllt, G2, G3 und G5 stehen als offen; das ist so entschieden (Entscheidung 59): Sie blockieren erst die Tickets ab Stufe 1.


**Tickets:** 6 von 10 belegt, 07, 17, 18 und 20 nur teilweise ([Urteile](ticket-urteile-rahmen-m1.md)). Die vier Zählungen oben gelten, der Meilenstein ist wegen TICKET-1 bis TICKET-4 und QUALITAET-1 noch nicht erreicht.

**`npm run check` mit zwei Workern (nachgeführt):** gelaufen auf `f7e1724df`, Exit 1.
- Abhängigkeiten, Format, alle Typen, ESLint, oxlint, Build und Budget: grün.
- Unit-Tests: 35 753 grün, 13 rot, 79 übersprungen. Dieselben 13 sind auf `main` rot. Ursache ist diese Maschine: sieben durch root, sechs durch gesetzte Git-Variablen. Ohne beides sind alle 195 Tests der sechs Dateien grün.
- `npm run quality` mit der Coverage dieses Laufs: **rot**, eine Funktion über der Schwelle, siehe QUALITAET-1.

## QUALITAET-1. P1 · `frameBoundary` liegt über der CRAP-Schwelle, `npm run check` und damit „CI grün“ scheitern

**Stelle:** `scripts/quality/quality.mjs:161`

**Befund:** CRAP 30, Komplexität 5, 0 % getestet. Die Funktion ist neu aus Ticket 17. Bisher stand sie nur als geschätzter Wert da, jetzt ist sie mit echter Coverage gemessen. „Entwurf grün“ misst das nicht, der volle Lauf eines bereiten Pull Requests schon.

**Vorschlag:** Den Lauf von fallow und die Auswertung nach `scripts/lib/app-frame.mjs` ziehen und dort testen, oder die Funktion teilen.
