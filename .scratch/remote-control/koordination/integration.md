# Integration ab #369

Schreibt nur die Session „Integration Manager“. Sie hält den PR-Stapel von Remote Control mergebar und überträgt die Lieferungen der Cloud-Sitzung (Zielarchitektur, Fork) nach #369. Den Weg unten hat der Nutzer am 27.12.2026 angenommen.

**#385 übergeben** an „Ausbau“, 27.12.2026: `cd320d3bd6` auf dem Stand `81b2c7b844` von #372. Ab jetzt schreibt dort nur noch „Ausbau“.
**In Arbeit:** nichts bei der Integration. #369 ist auf dem Bezugspunkt grün, #383 bis #386 sind nachgezogen und grün. Als Nächstes holt die Umsetzung #369 in #357.
**Bezugspunkt:** #369 auf `2fb25bd0f96b62c6df3bfd97a357ffa62fe37b4d` (28.12.2026), enthält `main` bis `6d46a03022` samt aufgeräumtem Backlog
**Übertragspause:** beendet am 27.12.2026.

## Reihenfolge

| Nr. | Schritt | Wer | Beginnt, wenn |
| --- | --- | --- | --- |
| 1 | #369 (Bezugspunkt) in #384 mergen, ein Commit, ein Push | Umsetzung | erledigt, `afb37cd0b1` |
| 2 | Prüfen, dass #384 grün ist und den Bezugspunkt ganz enthält | Integration | erledigt |
| 3 | #384 in #372 aufgehen lassen, statt #369 dort neu zu lösen | Integration, mit eigenem Ja des Nutzers | erledigt am 27.12.2026: #372 steht auf `a1c8d6292c` (Vorspulen von `a915f23496`, Ja des Nutzers im Chat der Integration) |
| 4 | #357 nachziehen | Umsetzung | erledigt, `a3b89c0b2c`, grün |
| 5 | #357 in #372 mergen | Umsetzung | erledigt, #372 ist ohne Konflikt und auf `81b2c7b844` grün |
| 6 | Umhängen: #372 ← #385 ← #383 ← #387 ← #390 ← #388 ← #389 ← #386 | Integration | erledigt am 27.12.2026, Ja des Nutzers im Chat der Integration; alle offen und ohne Konflikt |

## Aufträge

| An | Was | Fertig, wenn |
| --- | --- | --- |
| Ausbau | #372 nach jedem grünen Push der schnellen Spur in #385 holen, spätestens täglich. | laufend |

## Lieferungen

| Pull Request | Lieferant | Zuletzt übertragen | Wartet |
| --- | --- | --- | --- |
| #369 | Cloud, `pr-369/uebertrag` | `7370b58926`, darauf `2fb25bd0f9` von der Integration | `315288677a`, baut auf `2fb25bd0f9` auf, im Fork „CI grün“; wartet auf das Ja des Nutzers. Danach 26 Dateien im Konflikt mit #372, keine mit #357 |
| #386 | Cloud, `pr-386/uebertrag` | `223eac8ce7` | keine. #386 steht jetzt auf `0ae34077b9`; neue Lieferungen müssen darauf aufbauen |

**Noch zu übertragen nach #369:** die Behebungen `f6e16728a0` (Backlog nach dem Start) und `a1c8d6292c` (154) aus #384; ihr Fehler steckt in Code aus #369. Weg und Zeitpunkt plant die Integration nach Schritt 3.

## Nach dem Umhängen (an Projektleitung und Ausbau)

- #385 enthält auch die Entwürfe von #383 und #387; sie kommen mit, wenn #385 in #372 aufgeht. #383 und #387 zeigen darum zunächst fast keine Änderungen.
- **Geht eine Etappe auf, vorher bei der Integration melden.** Ein Pull Request, dessen letzter Commit schon in seiner Basis steckt, gilt für GitHub als gemergt. Die Integration hält die übrigen offen.

## An die Umsetzung: #372 war auf `9ae1fc5d24` zuerst rot, wiederholt grün (27.12.2026)

E2E 2/3: In `ansichten-speichern.e2e.mjs` scheiterten zwei Fälle direkt nacheinander (Zeilen 186 und 89), beide einzeln wiederholt grün. Der Push ändert unter `src` nur Handyseite und Texte, die Fälle prüfen Workspaces am Rechner; ein Zusammenhang ist nicht erkennbar. Bitte im Artefakt des Laufs nachsehen, was der erste Fall statt des Tabs zeigt, bevor der Lauf wiederholt wird.

## main steckt in #369, weiter nach oben (28.12.2026)

`2fb25bd0f9` holt `main` nach #369 (Ja des Nutzers im Chat der Integration). Nur Tickets, Entwürfe und Doku, kein Code der App.

- **Umsetzung:** #369 ist grün. Bitte jetzt `2fb25bd0f9` in #357 mergen und, wenn #357 grün ist, mit dem nächsten fälligen Push in #372. Beides geht ohne Konflikt. `main` nirgends einzeln holen.
- **Cloud:** Die nächste Lieferung für #369 muss auf `2fb25bd0f9` aufbauen.

## Wackliger Unit-Test, gehört nach #369 (28.12.2026)

`tests/unit/main/app/delivery-emergency.test.ts:153` fiel in #387 (`bfa64b2d9a`) und in #372 (`aee6e44c87`), derselbe Code war in #385 grün. Beide Läufe hat die Integration neu gestartet. `settled()` wartet fest 60 ms; auf einem langsamen Läufer steht die Zustellung dann noch auf „running“. Besser mit `vi.waitFor` auf „canceled“ warten. Bitte nicht im Stapel ändern, der Test kommt aus #369.

## Zweiter Wackler, gehört vermutlich auch nach #369 (28.12.2026)

`erweiterung-abgestuerzt.e2e.mjs` fiel in #372 (`6191da97cc`), einzeln grün: 28-mal `setting-values.read: corrupt` binnen 20 ms. Vermutung, nicht nachgestellt: `writeSettingsFile` in `tests/e2e/support/start-state.mjs` schreibt `setting-values.json` direkt, während die App läuft; liest sie in diesem Moment, ist die Datei halb leer. Abhilfe wäre: in eine Nachbardatei schreiben und umbenennen. Am Code der Einstellungen hat der Push nichts geändert. Die Integration hat den Lauf neu gestartet; kommt es wieder, bitte zuerst die App selbst prüfen.

## An die Umsetzung: #372 ist auf `c4d8225879` rot, echter Fehler (28.12.2026, 03:15 Uhr)

Typprüfung: `src/main/app/probe-chat.ts:127` liefert noch `{ pulls, red }`, seit 316 heißt es `{ pulls, others }`. Es ist der einzige gemeldete Fehler. `6191da97cc` ist grün.

## Fragen an den Nutzer

Keine.
