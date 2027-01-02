# 542: Beim Start vieler Sessions stand der Hauptprozess zweimal länger als eine halbe Sekunde

**What to build:** Es ist geklärt, ob die App beim Start vieler Sessions wirklich stockt oder nur der Rechner der CI. Ist es die App, wird die Ursache behoben.

**Type:** task

**Blocked by:** –

**Status:** ready-for-agent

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
- [ ] Mit diesen Angaben ist die Ursache benannt, an einem echten Ausfall oder an einer Messreihe in eigener Instanz, nicht neben dem Server des Nutzers.
  - Prüfung: critical · Zahlen im Ticket
- [ ] Liegt es an der App, bleibt die längste Pause in der Messreihe unter 500 ms.
  - Prüfung: critical · Messreihe vorher und nachher
- [ ] Die Grenze von 500 ms bleibt. Eine andere Messgröße, etwa eigene Rechenzeit statt Uhrzeit, entscheidet die Projektleitung mit den Zahlen.
  - Prüfung: review

## Comments

- 01.01.2027, Projektleitung: Angelegt nach Meldung der Integration. Vor 0.1.0 das erste Kriterium, denn es kostet wenig und jeder Ausfall hält einen Merge auf. Der Rest richtet sich nach dem, was es zeigt. Reihenfolge: nach 537 und 534.
- 01.01.2027, Umsetzung: Erstes Kriterium gebaut (`tests/e2e/support/main-pauses.mjs`). Die Meldung nennt Uhrzeit und Rechenzeit der längsten Pause und die Funktionen darin. Grenze und Messgröße sind unverändert.
  - **Erster Messwert, ein einziger Lauf auf dem Entwicklungsrechner:** längste Pause 127 ms, davon rechnete der Hauptthread 35 ms. Darin `fsync` 37 ms, Leerlauf 17 ms, Öffnen einer SQLite-Datei 15 ms.
  - **Vermutet:** Auf einem CI-Rechner mit langsamer Platte wächst dieses Warten; dann läge es an der App, auch ohne viel Rechenzeit. Wenig Rechenzeit allein heißt also nicht „der Rechner stand“, erst der Name der Funktion unterscheidet beides. Prüfweg: die Meldung des nächsten Ausfalls oder eine Messreihe (zweites Kriterium).
