# 127: E2E-Teile unter Windows und macOS reißen die Zeitgrenze

**What to build:** Kein Teil der E2E-Suite endet an der Zeitgrenze, und ein gescheiterter Fall steht auch dann im Protokoll, wenn ein Lauf abgebrochen wird.

**Type:** bug

**Status:** claimed

## Befund

- Windows 3/3: derselbe Schritt dauerte auf dem Branch des Hauptprojekts #472 669 s, dann 699 s, dann Abbruch bei 727 s. Die Grenze ist 12 Minuten (`.github/workflows/electron-e2e-plattform.yml`). Im abgebrochenen Lauf 53211941754, Job 164787930614, war kein Fall rot; zwei von 116 liefen nicht mehr.
- macOS 3/3: Nachtlauf 53228305525 auf `cf634144f8`, 113 von 116 grün, dann Abbruch. Ebenso Lauf 53249304625, Windows 3/3.
- Playwright schreibt die Fehlermeldungen erst am Ende. Im Job 164788587033 war deshalb nicht zu sehen, an welchem Schritt ein roter Fall scheiterte.

## Weg

Neu aufteilen, nicht die Grenze anheben (Wunsch des Delivery Managers). Die Zeiten in `tests/e2e/timings.json` stammen aus Linux; die Teile sind dort gleich lang und hier nicht.

## Abnahmekriterien

- [ ] Jeder Teil hat unter Windows und macOS in drei Läufen nacheinander mindestens zwei Minuten Abstand zur Grenze. Die Grenze bleibt, und kein Fall fällt weg.
  - Prüfung: critical · drei CI-Läufe, Zahl der Fälle vorher und nachher
- [x] Ein gescheiterter Fall steht mit Meldung und Schritt im Protokoll, sobald er endet, auch wenn der Lauf danach abgebrochen wird.
  - Prüfung: critical · Probelauf mit einem roten Fall und Abbruch
  - Beleg: befehl · Fork-Lauf 53277364111, Jobs 164991868458 (Windows) und 164991868787 (Linux): Fall, Schritt „Zweiter Schritt scheitert absichtlich“, Meldung und Codestelle stehen im Protokoll, zwei Minuten bevor GitHub den Schritt abbricht · fea18c559b
- [x] Unter Linux ändert sich die Dauer des längsten Teils höchstens um eine Minute.
  - Prüfung: standard · CI-Lauf
  - Beleg: befehl · Fork-Lauf 53280770849: 541, 503 und 460 s, 342 Fälle; der längste Teil brauchte vorher 612 s (53228305525 im Hauptprojekt), 621 s (53228091086) und 535 s (53249304625), wird also nicht länger · a71d8a6431

## Comments

- 2027-01-02, angelegt von der Inbox der Factories.
- 2027-01-02: Dasselbe bei den Unit-Tests eines Entwurfs: „Betroffene Unit-Tests (Linux, 1/2)“ endete im Fork-Lauf 53259777889 nach 20 Minuten ohne einen roten Test, der zweite Teil brauchte 12. Der zweite Anlauf endete genauso. Fork #56 verteilt große Entwürfe auf drei Teile; hier bleibt nur die E2E-Suite.
- 2027-01-02: Gebaut. Zwei Ursachen: `timings.json` kannte sieben neue Spec-Dateien nicht (zusammen rund 145 s, gezählt mit je wenigen Sekunden), und die Suite braucht unter Windows und macOS zusammen rund 1900 s. Drei gleich lange Teile lägen damit bei über 600 s. Darum dort vier Teile, unter Linux weiter drei, alle nach nachgezogenen Linux-Zeiten. Die Zeiten stammen aus den Protokollen der drei Läufe 53228305525 (Hauptprojekt), 53228091086 und 53249304625 (beide Fork), weil die Artefakte hier nicht lesbar waren; gerechnet mit derselben Funktion wie `npm run e2e:zeiten` (`specTimings`).
- 2027-01-02: Messung unter Windows, Fork-Lauf 53277359580, drei Durchgänge nebeneinander, Sekunden je Teil: 378/499/435/418, 369/524/495/471, 376/533/494/477. Vorher bis 727 s mit Abbruch. 326 Fälle vorher und nachher. Im dritten Durchgang war `wenn-das-anhaengen-scheitert.e2e.mjs:27` rot, das ist testarchitektur/90.
- 2027-01-02: Auf macOS mit Intel (`macos-15-intel`, Fork-Lauf 53280807744) rissen drei von drei gemessenen Teilen die Grenze. Die CI nutzt diesen Rechner nicht, die Zahl belegt für `macos-15` nichts.
- 2027-01-02: Das erste Kriterium bleibt offen, es fehlt macOS. Für `macos-15` fand GitHub meist keinen Rechner; gemessen sind in Lauf 53277359580 nur zwei Teile: 1/4 mit 585 s (135 s Abstand, samt Wiederholung der zwei roten Fälle aus testarchitektur/126) und 2/4 mit 514 s. Nachzuholen: drei Durchgänge aller vier Teile auf `macos-15`. Vorschlag: nach dem Merge aus drei Nachtläufen belegen; das entscheidet der Nutzer. Erwartete Zahl der Fälle: 330 wie vorher (85, 129, 116).
- 2027-01-02: Wo die Läufe liegen: 53228305525 und 53211941754 (auch im Befund) gehören zum Hauptprojekt `MichaelKayos/Minimap`, alle übrigen hier genannten, auch 53249304625, zum Fork `Luis85/Minimap-Fork`.
- 2027-01-02, nach der Durchsicht von Fork #63: Unter Windows lagen die Fallzeiten der vier Teile in den drei Durchgängen 76, 110 und 97 s auseinander, der längste Schritt brauchte 533 s. Eigene Zeiten je System bleiben trotzdem weg: 187 s Abstand zur Grenze. `e2e-timings.mjs` meldet neue Zeiten jetzt auch, wenn nur die Teilung in vier verrutscht (`largestShift`). Gemessen sind alle Werte vor dem Merge von main (`a62ceef65c`).
