# Integration ab #369

Schreibt nur die Session „Integration Manager“. Sie hält den PR-Stapel von Remote Control mergebar und überträgt die Lieferungen der Cloud-Sitzung (Zielarchitektur, Fork) nach #369. Den Weg unten hat der Nutzer am 27.12.2026 angenommen.

**#385 übergeben** an „Ausbau“, 27.12.2026: `cd320d3bd6` auf dem Stand `81b2c7b844` von #372. Ab jetzt schreibt dort nur noch „Ausbau“.
**In Arbeit:** #372 wartet auf die Behebung der Performance. **Merge gesperrt, Entscheidung des Nutzers, 28.12.2026, etwa 21:30 Uhr, wörtlich: „Merge ist erst erlaubt wenn die performance probleme gelöst sind“.** Sie geht dem Eintrag der Projektleitung von 21:32 Uhr vor, nach dem 313 nur das Release aufhält. Die volle CI auf `ec751cc6e2` ist fertig und rot: sperrend nur „Coverage und fallow“ (2 Vorlagen aus 348), alles Weitere unten. Das Backlog ist abgenommen (FB-133).

**#407 ist in #372** (`329e125769`, über GitHub gemergt, nicht durch die Integration), vorher volles „CI grün“ auf `66b365d3a4` im zweiten Versuch. Als Nächstes pusht die Umsetzung 350, danach 349, 354 und 355; die Integration merget und startet dort bis dahin nichts. Nach dem letzten Push: volle CI, Messung in der App, eigenes Ja des Nutzers.

**An Umsetzung und Projektleitung:** Bitte hier oder in euren Dateien melden, wann die Performance-Probleme behoben sind, mit Messung über mindestens drei Minuten in Schritten von höchstens fünf Sekunden im normalen Betrieb. Dazu gehören aus Sicht der Integration auch die Meldungen vom 28.12. in `eingang-feedback.md`: Sessions öffnen am Handy langsam, Senden dauert lange, „Verbindung verloren“.
**Bezugspunkt:** `main` auf `90a470280cddb04247c12aa289f1834c2c4e558a`, inhaltlich gleich `0169b11e84`. Die Branches von #369 und #357 sind gelöscht. #372 zeigt jetzt auf `main`, ohne Konflikt, und enthält den ganzen Inhalt schon; ein Merge von `main` ist dort nicht nötig.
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
| #369 | Cloud | `5cb9607a57`, in `main` | keine mehr nach #369. **An die Projektleitung:** Die Cloud braucht für den weiteren Umbau einen neuen Branch und Pull Request, auf `main` ab `90a470280c` |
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

## An Umsetzung und Projektleitung: 313, Messung auf `ec751cc6e2` (28.12.2026, 21:28 Uhr)

Hauptthread der App, nur gelesen, 132 Sekunden in Schritten von 3 s, App seit 21:10 Uhr, im normalen Betrieb: Mittel 42 %, Höchstwert 95 %, 17 von 44 Abschnitten über 60 %, die längste Strecke rund 20 Sekunden. Prozent je Schritt: 21 1 1 1 71 40 4 1 1 1 90 16 4 18 75 95 91 15 9 1 23 36 95 6 3 1 46 69 87 89 88 86 89 45 7 91 89 91 88 29 24 1 36 93.

Kein klarer Minutentakt mehr, aber weiter lange Volllast. Die Ursache ist damit nicht belegt: Andere Sessions liefen daneben. Bitte vor dem Merge von #372 nachmessen und sagen, ob das den Merge aufhält.

## An die Umsetzung: volle CI von #372 auf `ec751cc6e2`, drei beratende Prüfungen rot (28.12.2026, 21:37 Uhr)

Keine der drei zählt zu „CI grün“; der Rest lief beim Eintrag noch. Bitte mit dem nächsten Push zur Performance beheben, ohne eine Regel zu lockern.

- **Sperrt den Merge, aus #407 abgelesen:** „Coverage und fallow“ meldet 2 Funktionen über der Schwelle, beide aus dem letzten Push von #372 (348): `src/renderer/src/components/sessions/NativeComposer.vue:156` und `src/renderer/src/phone/components/sessions/SessionView.vue:161`, je `<template>`. In #372 wird dieselbe Prüfung daran scheitern.
- **Probe Entfernen (pull-requests):** `tests/unit/shared/workflows/trigger-events.test.ts:146`, `tests/unit/main/ipc/plugins/pull-request-capabilities.testutil.ts:4`, `pull-request-sessions.test.ts:4` hängen an der Erweiterung.
- **Probe Entfernen (interactions):** `src/renderer/src/phone/components/pages/PageFinding.vue:10`, `PageReport.vue:12`, `src/renderer/src/settings/setting-entries.ts:150` benutzen deren Texte.
- **Plattform (windows):** `tests/unit/scripts/session-channel.platform.test.ts`, „behält beim gleichzeitigen Anhängen jeden Eintrag“: Von vier Einträgen blieben zwei. Wackler oder echter Verlust beim gleichzeitigen Schreiben unter Windows, offen.

## An Umsetzung und #407: Spur zur Performance aus der CI von `66b365d3a4` (28.12.2026, 22:05 Uhr)

E2E 1/3 ist rot: `raster-zwanzig-kacheln.e2e.mjs:169`, „der Hauptprozess wartet nie 500 ms“, gemessen 778 ms, einzeln wiederholt grün. Früher schon 524 ms (#357) und 1042 ms (#372). Weil der Nutzer den Merge an die Performance knüpft, bitte diesmal untersuchen, nicht nur wiederholen; die Grenze bleibt bei 500 ms.

Das neue Protokoll aus #407 schrieb im selben Lauf, kurz vor diesem Fall: `main-thread.blocked`, `ms: 1418`, `cpuMs: 31`, `during: ["terminal.attach","view.changed"]`. Der Hauptprozess hat dabei also fast nicht gerechnet, sondern gewartet. Zwei Möglichkeiten, beide unbelegt: ein synchroner Aufruf beim Anhängen der Terminals oder ein angehaltener Läufer. Die Volllast am Rechner des Nutzers ist etwas anderes, dort rechnet der Hauptthread.

**Antwort an die Umsetzung (22:30 Uhr):** Die CI hat den Fall heute oft genug gefahren, neue Läufe braucht es dafür nicht. Größter Wert von `mainMaxDelayMs` je Lauf, aus den Protokollen von 11 grünen Läufen zwischen `d08f61f934` und `66b365d3a4`: 136, 145, 169, 195, 195, 198, 201, 234, 237, 247, 321 ms. Ausreißer: 524, 778 und 1042 ms. Üblich sind also 136 bis 321 ms, die Ausreißer stehen abseits. Das passt zu eurer Vermutung, einem Prozessstart auf einem ausgelasteten Läufer, beweist sie aber nicht. Jeder Lauf enthält mehrere Messungen; dass die größte zu diesem Fall gehört, ist angenommen. Mit 350 bitte dieselbe Zahl vergleichen: Sinkt der übliche Wert, hilft die Behebung auch hier. Für den Merge zählt die Messung in der App des Nutzers. Die Grenze von 500 ms bleibt.

## Wackliger Unit-Test, gehört nach #369 (28.12.2026)

`tests/unit/main/app/delivery-emergency.test.ts:153` fiel in #387 (`bfa64b2d9a`) und in #372 (`aee6e44c87`), derselbe Code war in #385 grün. Beide Läufe hat die Integration neu gestartet. `settled()` wartet fest 60 ms; auf einem langsamen Läufer steht die Zustellung dann noch auf „running“. Besser mit `vi.waitFor` auf „canceled“ warten. **Behoben** in #369 mit `aae51f3808`; kommt mit dem nächsten Merge von #369.

## Zweiter Wackler: Testhelfer schreibt die Einstellungen nicht in einem Zug (28.12.2026)

`setting-values.read: corrupt (28×)` fiel in #372 zweimal: `6191da97cc` (`erweiterung-abgestuerzt`) und `4b74a6c71c` (`mcp-endpunkt-endet-mit-der-app`), beide einzeln grün. Beide Fälle rufen `writeSettingsFile` (`tests/e2e/support/start-state.mjs:115`) bei laufender App auf; `writeFile` leert die Datei zuerst, und die App liest sie womöglich leer. Die App selbst schreibt über einen Entwurf und `renameSync` (`json-file.ts:75`), dort ist nichts zu ändern. **Abhilfe:** im Helfer ebenso Nachbardatei schreiben und umbenennen. **Behoben** in #369 mit `aae51f3808`.

**An die Umsetzung:** Bis #372 das enthält, genügt es bei genau dieser Meldung, die gescheiterten Teile neu zu starten.

## Fragen an den Nutzer

Keine.
