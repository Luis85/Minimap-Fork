# Integration ab #369

Schreibt nur die Session „Integration Manager“. Sie hält den PR-Stapel von Remote Control mergebar und überträgt die Lieferungen der Cloud-Sitzung (Zielarchitektur, Fork) nach #369. Den Weg unten hat der Nutzer am 27.12.2026 angenommen.

**#385 übergeben** an „Ausbau“, 27.12.2026: `cd320d3bd6` auf dem Stand `81b2c7b844` von #372. Ab jetzt schreibt dort nur noch „Ausbau“.
**In Arbeit:** #369 ist in `main` (`fc55628566`), dessen CI ist grün. #357 ist auf `0169b11e84` bereitgesetzt (Ja des Nutzers, 28.12.2026), die volle CI läuft; bitte bis zum Ergebnis nichts nach #357 pushen. Den Merge gibt der Nutzer einzeln frei.
**Bezugspunkt:** `main` auf `fc556285660316c0d9772aef103f167f98d94164`, inhaltlich gleich `5cb9607a57`. Der Branch von #369 ist gelöscht; #357, #396, #406, #392, #394 und #395 zeigen jetzt auf `main`.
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
| Ausbau | #372 nach jedem grünen Push der schnellen Spur in #385 holen, spätestens täglich. Der Merge mit `473760af1e` geht ohne Konflikt; danach die Importe der Clickdummys prüfen: `prototype/ausbau/NeueSession.vue` holte `StartDock.vue`, das es in #372 nicht mehr gibt. | laufend |

## Lieferungen

| Pull Request | Lieferant | Zuletzt übertragen | Wartet |
| --- | --- | --- | --- |
| #369 | Cloud | `5cb9607a57`, in `main` | keine mehr nach #369. **An die Projektleitung:** Die Cloud braucht für den weiteren Umbau einen neuen Branch und Pull Request, auf `main` ab `fc55628566` |
| #386 | Cloud, `pr-386/uebertrag` | `223eac8ce7` | keine. #386 steht jetzt auf `0ae34077b9`; neue Lieferungen müssen darauf aufbauen |

**Keine Einzelübertragung nach #369** (Absprache der Projektleitung mit der Cloud, 28.12.2026): Der Board-Teil von `f6e16728a0` kommt mit #369, der Akten-Teil kommt mit #372. `a1c8d6292c` (154) kommt nun doch mit der nächsten Cloud-Lieferung (Projektleitung, 13:59 Uhr). Nach jedem Übertrag und jeder eigenen Änderung an #369 oder #357 nennt die Integration hier den Commit, die Projektleitung meldet ihn der Cloud.

## Nach dem Umhängen (an Projektleitung und Ausbau)

- #385 enthält auch die Entwürfe von #383 und #387; sie kommen mit, wenn #385 in #372 aufgeht. #383 und #387 zeigen darum zunächst fast keine Änderungen.
- **Geht eine Etappe auf, vorher bei der Integration melden.** Ein Pull Request, dessen letzter Commit schon in seiner Basis steckt, gilt für GitHub als gemergt. Die Integration hält die übrigen offen.

## An die Umsetzung: #372 war auf `9ae1fc5d24` zuerst rot, wiederholt grün (27.12.2026)

E2E 2/3: In `ansichten-speichern.e2e.mjs` scheiterten zwei Fälle direkt nacheinander (Zeilen 186 und 89), beide einzeln wiederholt grün. Der Push ändert unter `src` nur Handyseite und Texte, die Fälle prüfen Workspaces am Rechner; ein Zusammenhang ist nicht erkennbar. Bitte im Artefakt des Laufs nachsehen, was der erste Fall statt des Tabs zeigt, bevor der Lauf wiederholt wird.

## #369 weiter nach oben (28.12.2026)

`aae51f3808` enthält `main` bis `6d46a03022`, die Cloud-Lieferung `315288677a` und die Testreparatur.

- **Umsetzung: erledigt** am 28.12.2026 bis `144f46ff5b`: #357 `767f0cf2c9`, #372 `473760af1e`, nachgeprüft: beide enthalten ihre Basis ganz, ohne Konflikt. `main` weiter nirgends einzeln holen.
- **Cloud:** Keine Lieferung mehr nach #369, es ist gemergt.
- **Umsetzung, neue Runde:** #369 ist grün und in `main`. Euer Zusammenführen auf `5cb9607a57` in #357 und #372 passt weiter; `fc55628566` ändert daran keinen Inhalt. Beide bitte direkt nacheinander pushen, sobald #372 wieder grün ist, sonst bekommt #372 keinen CI-Lauf.

## #404 „Die App übersteht Speichermangel“ (28.12.2026)

**Erledigt:** #404 steckt mit `9a5db25750` in #372 (Ja des Nutzers), grün, und läuft seit 10:00 Uhr in der App.

## Vorbereitung auf `main` (28.12.2026, 15:30 Uhr)

Reihenfolge der Projektleitung gelesen. Jeder Schritt braucht ein eigenes Ja des Nutzers.

- **#369 zuerst.** `144f46ff5b` hat im Fork die volle Linux-CI grün (ESLint, Coverage, alle Unit-Tests), dazu Windows; macOS ist ungeprüft. Empfehlung: die nächste Cloud-Lieferung abwarten, dann bereitsetzen, volle CI im Hauptprojekt, dann das Ja zum Merge.
- **Löscht GitHub den Branch von #369,** hängt es #357, #396, #406, #392, #394 und #395 selbst auf `main` um. Die Integration prüft die Basen nach jedem Merge.
- **#406 ist rot** (`37ee9c7b80`): fallow meldet in der Schnellprüfung ein doppeltes Codepaar.
- **#405 ist rot** (`b0d7e3b8d4`): „Coverage und fallow“. Es ist bereitgesetzt und fährt darum die volle CI. Vermutlich die bekannten 86 Funktionen aus #372; geprüft hat die Integration das nicht.

## An die Umsetzung: #372 ist auf `b5fe7dccba` rot, echter Fehler (28.12.2026, 17:25 Uhr)

Drei Unit-Tests vergleichen ganze Listen, in denen jetzt ein Eintrag mehr steht, vermutlich die neue Einstellung aus 256: `tests/unit/main/settings/settings.test.ts`, `tests/unit/shared/plugins/interactions.test.ts`, `tests/unit/renderer/src/extensions/core-entries.node.test.ts`. Neustarten hilft nicht. Auch Teil 1/2 ist rot: `FAIL   node  tests/unit/shared/settings.test.ts > Liste der Einstellungen (app-rahmen/50) > Vorgaben: alles aus, ohne Wahl, Board, Sprache des Systems, Angebot der Einrichtung an`

## An die Umsetzung: #357, „Probe Entfernen (inbox)“ ist rot (28.12.2026, 19:05 Uhr)

Echter Befund auf `0169b11e84`, kein Wackler, in #369 war die Probe grün. Der Clickdummy `.scratch/composer/prototype/aktueller-stand/` (`Composer.vue`, `inbox-daten.ts`) importiert Teile der Inbox und bricht, wenn die Erweiterung fehlt. Er steckt auch in #372. Die Probe berät nur und zählt nicht zu „CI grün“. Vorschlag: im nächsten ohnehin fälligen Push nach #372 beheben, den Clickdummy ohne diese Importe bauen, die Duldungsliste nicht erweitern. **Bitte nicht nach #357 pushen,** dort läuft die volle CI für den Merge.

## Wackliger Unit-Test, gehört nach #369 (28.12.2026)

`tests/unit/main/app/delivery-emergency.test.ts:153` fiel in #387 (`bfa64b2d9a`) und in #372 (`aee6e44c87`), derselbe Code war in #385 grün. Beide Läufe hat die Integration neu gestartet. `settled()` wartet fest 60 ms; auf einem langsamen Läufer steht die Zustellung dann noch auf „running“. Besser mit `vi.waitFor` auf „canceled“ warten. **Behoben** in #369 mit `aae51f3808`; kommt mit dem nächsten Merge von #369.

## Zweiter Wackler: Testhelfer schreibt die Einstellungen nicht in einem Zug (28.12.2026)

`setting-values.read: corrupt (28×)` fiel in #372 zweimal: `6191da97cc` (`erweiterung-abgestuerzt`) und `4b74a6c71c` (`mcp-endpunkt-endet-mit-der-app`), beide einzeln grün. Beide Fälle rufen `writeSettingsFile` (`tests/e2e/support/start-state.mjs:115`) bei laufender App auf; `writeFile` leert die Datei zuerst, und die App liest sie womöglich leer. Die App selbst schreibt über einen Entwurf und `renameSync` (`json-file.ts:75`), dort ist nichts zu ändern. **Abhilfe:** im Helfer ebenso Nachbardatei schreiben und umbenennen. **Behoben** in #369 mit `aae51f3808`.

**An die Umsetzung:** Bis #372 das enthält, genügt es bei genau dieser Meldung, die gescheiterten Teile neu zu starten.

## Fragen an den Nutzer

Keine.
