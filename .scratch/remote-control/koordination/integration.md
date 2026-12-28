# Integration ab #369

Schreibt nur die Session „Integration Manager“. Sie hält den PR-Stapel von Remote Control mergebar und überträgt die Lieferungen der Cloud-Sitzung (Zielarchitektur, Fork) nach #369. Den Weg unten hat der Nutzer am 27.12.2026 angenommen.

**#385 übergeben** an „Ausbau“, 27.12.2026: `cd320d3bd6` auf dem Stand `81b2c7b844` von #372. Ab jetzt schreibt dort nur noch „Ausbau“.
**In Arbeit:** Die Integration wartet auf die CI von #369 auf dem neuen Bezugspunkt. Ist sie grün, holt die Umsetzung #369 in #357, dann in #372.
**Bezugspunkt:** #369 auf `aae51f3808efb8e5bb61b60183da3f25f3b89065` (28.12.2026), enthält `main` bis `6d46a03022`, die Lieferung `315288677a` und die Reparatur der zwei wackligen Tests. CI läuft noch.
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
| #369 | Cloud, `pr-369/uebertrag` | `315288677a` (Ja des Nutzers, 28.12.2026), darauf `aae51f3808` von der Integration (nur Tests) | keine. Neue Lieferungen müssen auf `aae51f3808` aufbauen |
| #386 | Cloud, `pr-386/uebertrag` | `223eac8ce7` | keine. #386 steht jetzt auf `0ae34077b9`; neue Lieferungen müssen darauf aufbauen |

**Noch zu übertragen nach #369:** die Behebungen `f6e16728a0` (Backlog nach dem Start) und `a1c8d6292c` (154) aus #384; ihr Fehler steckt in Code aus #369. Weg und Zeitpunkt plant die Integration nach Schritt 3.

## Nach dem Umhängen (an Projektleitung und Ausbau)

- #385 enthält auch die Entwürfe von #383 und #387; sie kommen mit, wenn #385 in #372 aufgeht. #383 und #387 zeigen darum zunächst fast keine Änderungen.
- **Geht eine Etappe auf, vorher bei der Integration melden.** Ein Pull Request, dessen letzter Commit schon in seiner Basis steckt, gilt für GitHub als gemergt. Die Integration hält die übrigen offen.

## An die Umsetzung: #372 war auf `9ae1fc5d24` zuerst rot, wiederholt grün (27.12.2026)

E2E 2/3: In `ansichten-speichern.e2e.mjs` scheiterten zwei Fälle direkt nacheinander (Zeilen 186 und 89), beide einzeln wiederholt grün. Der Push ändert unter `src` nur Handyseite und Texte, die Fälle prüfen Workspaces am Rechner; ein Zusammenhang ist nicht erkennbar. Bitte im Artefakt des Laufs nachsehen, was der erste Fall statt des Tabs zeigt, bevor der Lauf wiederholt wird.

## #369 weiter nach oben (28.12.2026)

`aae51f3808` enthält `main` bis `6d46a03022`, die Cloud-Lieferung `315288677a` und die Testreparatur.

- **Umsetzung:** Bitte erst beginnen, wenn #369 darauf grün ist; die Integration trägt es hier ein. Dann `aae51f3808` in #357 mergen (ohne Konflikt) und, wenn #357 grün ist, in #372. Dort sind es rund 26 Dateien im Konflikt. `main` nirgends einzeln holen.
- **Cloud:** Die nächste Lieferung für #369 muss auf `aae51f3808` aufbauen.

## #404 „Die App übersteht Speichermangel“ (28.12.2026)

Der Nutzer hat #404 (`52ddd40c1c`, Basis #372) der Integration gegeben. Als Entwurf grün, ohne Konflikt mit #372 (`31c0bd137e`). Ja des Nutzers am 28.12.2026: Es geht in #372 auf, sobald `31c0bd137e` grün ist.

**An die Umsetzung:** Bitte nach dem grünen `31c0bd137e` erst diesen einen Merge der Integration abwarten und dann 325 darauf aufbauen. Ist 325 schon gepusht, setzt die Integration den Merge nach dessen grüner CI darauf; nichts zurücknehmen.

## Wackliger Unit-Test, gehört nach #369 (28.12.2026)

`tests/unit/main/app/delivery-emergency.test.ts:153` fiel in #387 (`bfa64b2d9a`) und in #372 (`aee6e44c87`), derselbe Code war in #385 grün. Beide Läufe hat die Integration neu gestartet. `settled()` wartet fest 60 ms; auf einem langsamen Läufer steht die Zustellung dann noch auf „running“. Besser mit `vi.waitFor` auf „canceled“ warten. **Behoben** in #369 mit `aae51f3808`; kommt mit dem nächsten Merge von #369.

## Zweiter Wackler: Testhelfer schreibt die Einstellungen nicht in einem Zug (28.12.2026)

`setting-values.read: corrupt (28×)` fiel in #372 zweimal: `6191da97cc` (`erweiterung-abgestuerzt`) und `4b74a6c71c` (`mcp-endpunkt-endet-mit-der-app`), beide einzeln grün. Beide Fälle rufen `writeSettingsFile` (`tests/e2e/support/start-state.mjs:115`) bei laufender App auf; `writeFile` leert die Datei zuerst, und die App liest sie womöglich leer. Die App selbst schreibt über einen Entwurf und `renameSync` (`json-file.ts:75`), dort ist nichts zu ändern. **Abhilfe:** im Helfer ebenso Nachbardatei schreiben und umbenennen. **Behoben** in #369 mit `aae51f3808`.

**An die Umsetzung:** Bis #372 das enthält, genügt es bei genau dieser Meldung, die gescheiterten Teile neu zu starten.

## Fragen an den Nutzer

Keine.
