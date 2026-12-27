# Integration ab #369

Schreibt nur die Session „Integration Manager“. Sie hält den PR-Stapel von Remote Control mergebar und überträgt die Lieferungen der Cloud-Sitzung (Zielarchitektur, Fork) nach #369. Den Weg unten hat der Nutzer am 27.12.2026 angenommen.

**In Arbeit:** #384: #369 hineinholen (Umsetzung)
**Bezugspunkt:** #369 auf `9d4625e0a6217400af632ee64442cf7672c493d8`
**Übertragspause:** ja, bis der Merge von #369 in #384 gepusht und grün ist. So lange kommt kein neuer Stand nach #369; danach der neueste in einem Schritt.

## Reihenfolge

| Nr. | Schritt | Wer | Beginnt, wenn |
| --- | --- | --- | --- |
| 1 | #369 (Bezugspunkt) in #384 mergen, ein Commit, ein Push | Umsetzung | läuft |
| 2 | Prüfen, dass #384 grün ist und den Bezugspunkt ganz enthält | Integration | 1 gepusht ist |
| 3 | #384 in #372 aufgehen lassen, statt #369 dort neu zu lösen | Integration, mit eigenem Ja des Nutzers | 2 erfüllt ist und der Nutzer den Zeitpunkt nennt: Jedes Handy muss danach neu gekoppelt werden |
| 4 | #357 nachziehen | Umsetzung | 2 erfüllt ist |
| 5 | #383, #387, #385, #388, #386, #390 und #389 von unten nach oben auffrischen | plant die Integration | 3 und 4 fertig sind |

## Aufträge

| An | Was | Fertig, wenn |
| --- | --- | --- |
| Umsetzung | **Bis 2 erfüllt ist, #369 weder in #372 noch in #357 holen.** Sonst werden dieselben Konflikte zweimal gelöst: #372 hat direkt mit #369 welche in 137 Dateien. | Schritt 2 ist erfüllt |
| Umsetzung | Nach Schritt 2: #369 in #357 mergen (5 Dateien im Konflikt) und dabei die Lösungen aus #384 übernehmen, soweit sie dieselben Stellen betreffen. | #357 ist ohne Konflikt mit #369 und grün |

## Lieferungen

| Pull Request | Lieferant | Zuletzt übertragen | Wartet |
| --- | --- | --- | --- |
| #369 | Cloud, `pr-369/uebertrag` | `9d4625e0a6` | keine |
| #386 | Cloud, `pr-386/uebertrag` | `223eac8ce7` | keine |

## Fragen an den Nutzer

Keine.
