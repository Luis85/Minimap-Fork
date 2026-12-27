# Integration ab #369

Schreibt nur die Session „Integration Manager“. Sie hält den PR-Stapel von Remote Control mergebar und überträgt die Lieferungen der Cloud-Sitzung (Zielarchitektur, Fork) nach #369. Den Weg unten hat der Nutzer am 27.12.2026 angenommen.

**In Arbeit:** CI von #357 auf `a3b89c0b2c`. Danach #357 in #372 (Schritt 5).
**Bezugspunkt:** #369 auf `7370b589267e972db89e360d0035e0b17b52b0a0` (27.12.2026)
**Übertragspause:** beendet am 27.12.2026.

## Reihenfolge

| Nr. | Schritt | Wer | Beginnt, wenn |
| --- | --- | --- | --- |
| 1 | #369 (Bezugspunkt) in #384 mergen, ein Commit, ein Push | Umsetzung | erledigt, `afb37cd0b1` |
| 2 | Prüfen, dass #384 grün ist und den Bezugspunkt ganz enthält | Integration | erledigt |
| 3 | #384 in #372 aufgehen lassen, statt #369 dort neu zu lösen | Integration, mit eigenem Ja des Nutzers | erledigt am 27.12.2026: #372 steht auf `a1c8d6292c` (Vorspulen von `a915f23496`, Ja des Nutzers im Chat der Integration) |
| 4 | #357 nachziehen | Umsetzung | gepusht als `a3b89c0b2c`, enthält den Bezugspunkt, ohne Konflikt; CI läuft |
| 5 | #357 in #372 mergen, 35 Dateien im Konflikt, ein Commit, ein Push. Das bringt #372 auch die CI zurück und `7370b58926` in die App | Umsetzung | #357 grün ist, das Handy des Nutzers wieder gekoppelt ist und die Projektleitung das Ja des Nutzers hat. Bis dahin kein Push nach #372 |
| 6 | #383, #387, #385, #388, #386, #390 und #389 von unten nach oben auffrischen. #383 braucht #372 als Basis, weil #384 gemergt ist | plant die Integration | 5 fertig und grün ist |

## Aufträge

| An | Was | Fertig, wenn |
| --- | --- | --- |
| Umsetzung | **#369 nicht direkt in #372 holen,** #372 bekommt es über #357 (Schritt 5). | Schritt 5 ist erledigt |
| Umsetzung | Schritt 5, sobald er beginnen darf. | #372 ist ohne Konflikt mit #357 und grün |

## Lieferungen

| Pull Request | Lieferant | Zuletzt übertragen | Wartet |
| --- | --- | --- | --- |
| #369 | Cloud, `pr-369/uebertrag` | `7370b58926` | keine |
| #386 | Cloud, `pr-386/uebertrag` | `223eac8ce7` | keine |

**Noch zu übertragen nach #369:** die Behebungen `f6e16728a0` (Backlog nach dem Start) und `a1c8d6292c` (154) aus #384; ihr Fehler steckt in Code aus #369. Weg und Zeitpunkt plant die Integration nach Schritt 3.

## Fragen an den Nutzer

Keine. Das Ja zu Schritt 5 holt die Projektleitung.
