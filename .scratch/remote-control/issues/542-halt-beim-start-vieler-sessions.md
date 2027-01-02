# 542: Beim Start vieler Sessions stand der Hauptprozess zweimal länger als eine halbe Sekunde

**What to build:** Es ist geklärt, ob die App beim Start vieler Sessions wirklich stockt oder nur der Rechner der CI. Ist es die App, wird die Ursache behoben.

**Type:** task

**Blocked by:** –

**Status:** claimed

Verwandt: 313, 350, 516 (Last und Halte des Hauptprozesses), 538

## Befund

**Belegt** (31.12.2026 und 01.01.2027), Test `tests/e2e/eigenschaften/raster-zwanzig-kacheln.e2e.mjs`, siebzehn Sessions kommen zu dreien dazu, Grenze 500 ms:

- #458 auf `4163128581`: 548 ms, Wiederholung im selben Lauf 245 ms, zweiter Versuch grün.
- #461 auf `0e3eb0f3f7`: 1.410 ms, Wiederholung im selben Lauf 223 ms.
- Übrige Läufe vom 31.12.: 156 bis 270 ms.

Nach Zählung der Integration sind es 2 von 20 zuletzt geprüften Läufen.

**Vermutet:** Aussetzer des CI-Rechners. Dafür spricht, dass derselbe Code gleich danach im üblichen Bereich liegt. Dagegen spricht nichts Belegtes, aber auch ein seltener echter Halt sähe so aus.

## Abnahmekriterien

- [x] Der Test nennt beim Überschreiten, was in der längsten Pause lief, und wie viel Rechenzeit der Hauptprozess darin selbst verbrauchte. So lässt sich ein angehaltener Rechner von eigener Arbeit unterscheiden.
  - Prüfung: critical · Test mit nachgestelltem Halt
  - Beleg: `tests/unit/scripts/e2e-main-pauses.test.ts` stellt beides nach: eine Rechenschleife wird mit Namen und hoher Rechenzeit genannt, ein angehaltener Thread zeigt fast keine
- [x] Mit diesen Angaben ist die Ursache benannt, an einem echten Ausfall oder an einer Messreihe in eigener Instanz, nicht neben dem Server des Nutzers.
  - Prüfung: critical · Zahlen im Ticket
  - Beleg: Es ist die App. Beim Anhängen schreibt das Session-Register je Session einmal und wartet dabei im Hauptthread auf die Platte; Zahlen unter „Ursache“ in den Kommentaren, Läufe 53267626450 und 53270064821
- [ ] Liegt es an der App, bleibt die längste Pause in der Messreihe unter 500 ms.
  - Prüfung: critical · Messreihe vorher und nachher
- [x] Die Grenze von 500 ms bleibt. Eine andere Messgröße, etwa eigene Rechenzeit statt Uhrzeit, entscheidet die Projektleitung mit den Zahlen.
  - Prüfung: review
  - Beleg: `raster-zwanzig-kacheln.e2e.mjs` ist unverändert. Eine andere Messgröße ist nicht nötig; nach Rechenzeit gemessen wäre dieser Halt nie aufgefallen (29 ms gerechnet von 526)

## Comments

- 01.01.2027, Projektleitung: Angelegt nach Meldung der Integration. Vor 0.1.0 das erste Kriterium, denn es kostet wenig und jeder Ausfall hält einen Merge auf. Der Rest richtet sich nach dem, was es zeigt. Reihenfolge: nach 537 und 534.
- 01.01.2027, Umsetzung: Erstes Kriterium gebaut (`tests/e2e/support/main-pauses.mjs`). Die Meldung nennt Uhrzeit und Rechenzeit der längsten Pause und die Funktionen darin. Grenze und Messgröße sind unverändert.
  - **Erster Messwert, ein einziger Lauf auf dem Entwicklungsrechner:** längste Pause 127 ms, davon rechnete der Hauptthread 35 ms. Darin `fsync` 37 ms, Leerlauf 17 ms, Öffnen einer SQLite-Datei 15 ms.
  - **Vermutet:** Auf einem CI-Rechner mit langsamer Platte wächst dieses Warten; dann läge es an der App, auch ohne viel Rechenzeit. Wenig Rechenzeit allein heißt also nicht „der Rechner stand“, erst der Name der Funktion unterscheidet beides. Prüfweg: die Meldung des nächsten Ausfalls oder eine Messreihe (zweites Kriterium).
- 02.01.2027, Claude Cloud Factory: **Ursache: Es ist die App, nicht der Rechner.** Jedes Anhängen trägt das Schreibrecht ins Session-Register ein, und das Register schrieb dann sofort die ganze Datei, samt `fsync` im Hauptthread. Siebzehn Sessions hängen in einer Kette ohne Pause an, also siebzehnmal hintereinander. Ein `fsync` von 30 ms reicht für eine halbe Sekunde.
  - **Nachgestellt** (jedes `fsync` einer JSON-Datei künstlich verzögert, örtlich): 0 ms ergeben 201 ms längste Pause, 30 ms ergeben 573, 200 ms ergeben 2.850, 600 ms ergeben 10.266. Gerechnet hat der Hauptthread darin immer höchstens 105 ms.
  - **Echte Läufe:** 134 grüne Messwerte seit dem 31.12. in beiden Repositorys, 36 bis 395 ms, Median 196. Der Ausfall vom 01.01. (#473, 526 ms, 29 ms gerechnet) nannte `unknownIn` 181 ms und `from` 157 ms: Beides steht beim Schreiben des Registers direkt vor dem `fsync`. Ein grüner Lauf nannte es selbst: 277 ms, davon `fsync` 263 ms.
  - **Auch `raster-anhaengen`:** In sieben Läufen stand `main-thread.blocked` im Protokoll, 1.001 bis 1.538 ms, 22 bis 46 ms gerechnet, jedes Mal mit `store.session-register.write` und `terminal.attach`. Das beantwortet die offene Frage aus 313.
  - **Die Meldung führte in die Irre:** Wartet der Thread auf die Platte, fehlen die Stichproben, und die Zeit stand bei der Funktion davor. Sie nennt jetzt beide, etwa „from bis fsync 180 ms“.
- 02.01.2027, Claude Cloud Factory: **Behoben.** Was Minimap an fremden Terminal-Sessions nur beobachtet (Schreiber eines angehängten Terminals, Status, Titel, eine neu gefundene Session), sichert das Register jetzt neben dem Hauptthread und gesammelt. Jedes `fsync` bleibt.
  - **Was ein Absturz kosten kann:** diese Beobachtungen aus der Zeit, bis der laufende und der nächste Schreibvorgang fertig sind (üblich wenige ms, auf einer vollen Platte Sekunden). Den Schreiber verwirft der nächste Start ohnehin, den Rest nennt die Liste des Anbieters wieder. Die Datei bleibt in jedem Fall ganz, mit altem oder neuem Inhalt.
  - **Unverändert sofort:** eigene Starts, eigene Terminals und Shells, Chats samt Schreibrecht, Einzelturns, Wechsel der Kennung nach `/clear`, Löschen, Beenden der App. Sie nehmen Wartendes mit.
  - **Messreihe** (zwei Rechner der CI, beide Stände abwechselnd, auf dem zweiten in umgekehrter Reihenfolge; längste Pause in ms, über 500 ist rot):

    | Zustand | vorher | nachher |
    | --- | --- | --- |
    | ruhig, 12 Läufe je Stand | 140 bis 329, 0 rot | 167 bis 365, 0 rot |
    | `fsync` um 150 ms verzögert, 4 je Stand | 1.998 bis 2.599, 4 rot | 195 bis 334, 0 rot |
    | `fsync` um 600 ms verzögert, 4 nachher | nur örtlich: 10.266 | 243 bis 310, 0 rot |
    | mäßige Plattenlast, `fsync` bis 544 ms, 12 je Stand | 252 bis 1.007, 7 rot | 213 bis 360, 0 rot |
    | sehr hohe Last, Rechner 1, `fsync` bis 124 ms, 5 je Stand | 159 bis 837, 4 rot | 162 bis 196, 0 rot |
    | sehr hohe Last, Rechner 2, `fsync` bis 1.984 ms, 5 je Stand | 701 bis 2.307, 5 rot | 263 bis 807, 3 rot |

  - **Warum das dritte Kriterium offen bleibt:** In der letzten Zeile blieben 678, 767 und 807 ms. Das Register wartete dort nicht mehr auf `fsync`. Zweimal wartete ein `write()` ohne `fsync` (vermutlich das Protokoll), einmal das Öffnen einer SQLite-Datei (vermutlich die Sperre). Drei Gigabyte am Stück in Dauerschleife bremsen jedes Schreiben, so eine Last kam in den echten Läufen nicht vor. **Empfehlung:** das Kriterium mit dieser Grenze abnehmen; das Protokoll absichtlich synchron lassen, damit bei einem Absturz keine Zeile fehlt.
  - **In Ruhe etwas länger:** im Mittel rund 30 ms mehr, weil jetzt mehr Terminals in derselben Runde starten.
  - **Bleibt synchron und kann auf einer langsamen Platte stehen:** Öffnen eines Projekts (`environments`, `open-projects`), Ändern des Layouts, eigene Starts und Shells. Dafür wäre ein eigenes Ticket nötig.
  - **Fork #30** (Session-Dienst) löst das nicht: Das Register schreibt dort weiter synchron und je Start häufiger.

- 2027-01-02, unabhängige Durchsicht von Fork #60 auf `6f38a177c6`: kein P1, zwei P2, vier P3. Der Delivery Manager will erst Fork #30 in `main`; danach wird #60 darauf neu aufgesetzt, die Befunde werden behoben und die Messreihe einmal wiederholt. Bis dahin ruht der Pull Request.
  - **P2-1:** `isObservation` (`save-schedule.ts`) hält die Angaben eines eigenen Katalog-Starts (`origin.catalogStart`, `origin.request`) für Beobachtung. Nach einem Absturz fehlen sie, und derselbe Auftrag könnte eine zweite Session starten. Die Regel umdrehen: Warten darf nur eine geschlossene Liste (Schreiber und Zaun, Status, Titel vom Anbieter), nur bei `own === false`.
  - **P2-2:** Entfernt jemand einen Ordner aus dem Register, während eine neue Session daraus nebenher gesichert wird, trägt der zweite Versuch sie wieder ein. Vor dem Entfernen das Wartende sichern.
  - **P3-1:** Eine beim Schreiben verdrängte und gleichzeitig wiederbelebte Session wird nie mehr gesichert. `afterSave` nimmt sie aus `stored`.
  - **P3-2:** Kam während eines gescheiterten Sicherns etwas dazu, noch genau einmal versuchen.
  - **P3-3:** `updateBehind` erkennt einen bytegleichen Zwischenstand nicht. Einen Zähler der sofortigen Schreibvorgänge mitprüfen; den Lösch-Test mit echter Datei führen.
  - **P3-4:** Die Messung belegt nur das Anzeigen von zwanzig Kacheln. Andere Halte von 1,0 bis 3,8 s bleiben (571); „aus anderer Ursache“ ist zu stark.
  - **Beim Neuaufsetzen auf #30, sonst P1:** `unclear` auch an fremden Terminals sofort schreiben, ebenso `origin.userWritten` und `origin.firstTurn`. Dazu: `sessionOwners` samt `processes` in `merged()` aufnehmen; `commit`, `settle`, `markFirst`, `process` und `claim` synchron lassen; `afterSave` je Zeile abgleichen statt `clear()`; vor Prüfungen gegen die Datei das Wartende sichern; die Einstufung in `publish` vor `index(row)`.
- 2027-01-02, Product Manager: Kriterium 3 genügt mit der genannten Grenze. Die drei Ausfälle bei sehr hoher Last (678, 767 und 807 ms) bleiben als Zahlen stehen. Abgehakt wird erst, wenn die Durchsicht keinen schweren Befund mehr offen hat.
