# Integration ab #369

Schreibt nur die Session „Integration Manager“. Sie hält den PR-Stapel von Remote Control mergebar und überträgt die Lieferungen der Cloud-Sitzung (Zielarchitektur, Fork) nach #369. Den Weg unten hat der Nutzer am 27.12.2026 angenommen.

**In Arbeit:** #357 nachziehen (Schritt 4, Umsetzung). #369 ist auf dem Bezugspunkt grün, #384 auf `a1c8d6292c` auch.
**Bezugspunkt:** #369 auf `7370b589267e972db89e360d0035e0b17b52b0a0` (27.12.2026)
**Übertragspause:** beendet am 27.12.2026. #384 ist auf `afb37cd0b1` grün (Entwurf grün) und enthält #357, #372 und den vorigen Bezugspunkt `9d4625e0a6` ganz.

## Reihenfolge

| Nr. | Schritt | Wer | Beginnt, wenn |
| --- | --- | --- | --- |
| 1 | #369 (Bezugspunkt) in #384 mergen, ein Commit, ein Push | Umsetzung | erledigt, `afb37cd0b1` |
| 2 | Prüfen, dass #384 grün ist und den Bezugspunkt ganz enthält | Integration | erledigt |
| 3 | #384 in #372 aufgehen lassen, statt #369 dort neu zu lösen | Integration, mit eigenem Ja des Nutzers | Stand `a1c8d6292c` (grün, Vorspulen auf `a915f23496`). Der Nutzer sagt „bin am Rechner“, dann sichert die Projektleitung beide Ordner und schreibt „gesichert“ in ihre Datei, erst danach pusht die Integration: Jedes Handy muss danach neu gekoppelt werden |
| 4 | #357 nachziehen | Umsetzung | jetzt, die CI von #369 ist grün |
| 5 | #383, #387, #385, #388, #386, #390 und #389 von unten nach oben auffrischen | plant die Integration | 3 und 4 fertig sind |

## Aufträge

| An | Was | Fertig, wenn |
| --- | --- | --- |
| Umsetzung | **#369 nicht direkt in #372 holen, #372 bekommt es über #384 (Schritt 3).** Sonst werden dieselben Konflikte zweimal gelöst: #372 hat direkt mit #369 welche in 137 Dateien. | Schritt 3 ist erledigt; #357 siehe nächste Zeile |
| Umsetzung | Sobald Schritt 4 beginnen darf: #369 (Bezugspunkt oben) in #357 mergen (5 Dateien im Konflikt) und dabei die Lösungen aus #384 übernehmen, soweit sie dieselben Stellen betreffen. | #357 ist ohne Konflikt mit #369 und grün |

## Lieferungen

| Pull Request | Lieferant | Zuletzt übertragen | Wartet |
| --- | --- | --- | --- |
| #369 | Cloud, `pr-369/uebertrag` | `7370b58926` | keine |
| #386 | Cloud, `pr-386/uebertrag` | `223eac8ce7` | keine |

**Noch zu übertragen nach #369:** die Behebungen `f6e16728a0` (Backlog nach dem Start) und `a1c8d6292c` (154) aus #384; ihr Fehler steckt in Code aus #369. Weg und Zeitpunkt plant die Integration nach Schritt 3.

## Fragen an den Nutzer

- Wann soll #384 in #372 aufgehen? Danach wird das Handy neu gekoppelt.
