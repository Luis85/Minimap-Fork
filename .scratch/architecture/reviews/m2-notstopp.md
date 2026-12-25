# AGENT-34: Der Notstopp bricht laufende Turns sofort ab

Geprüft: `e16a0bda72b9e55c7757958f74d327e07c3cebe1` (`pr-369/befunde-notstopp`) gegen `pr-369/stand` `d8695a76f9fe8188ac6ff147e421ca45c2f9df2f`, 25. Dezember 2026. Diff allein gelesen, dazu eine eigene Probe gegen alt und neu; kein zweiter Prüfer.

**Urteil: noch nicht mergebar** wegen M2-9. Der gemeldete Fall AGENT-34 ist weg.

## Was hält

- `emergency()` in `delivery-service.ts`, von Hand mit AGENT-35 zusammengeführt: Ist der Zusteller offen, bricht er im selben Aufruf ab. Öffnet er erst, wartet der Notstopp auf ihn; bis dahin steht `stopping`, und `hasCapacity` lässt nichts beginnen. Ohne Journal bleibt die Pause vorgemerkt wie bei AGENT-35. Nur gelesen, kein Befund.
- Reserviert, aber noch nicht gestartet: Der Turn endet `canceled`, der Anbieter sieht ihn nicht (eigene Tests der Lieferung).
- Lokal: Regeltests 1296 grün; Unit-Tests von Inbox, Agenten und Zusammenbau 2136 grün, 25 übersprungen, 1 rot (`git-panel-native`, hier fehlt `ssh-keygen`); Typprüfung von Hauptprozess und E2E und `quality:static` grün, `quality:change` gegen den Stand ohne neuen Befund. Keine bestehende Erwartung geändert. Nicht gefahren: E2E, `vue-tsc`.

## M2-9 (P1, owner improvement): Nach einem Stopp wird eine Antwort noch veröffentlicht

- **Regel:** MI-10 der Inbox: Ein unbestätigter Stopp erscheint nicht als erledigt. Dazu die Regel der Lieferung selbst: Ein Stopp nimmt nur ein *vorliegendes* Ergebnis nicht zurück.
- **Beleg:** `turnStop` in `src/main/agent-inbox/delivery-turn.ts` übergeht den Stopp des Nutzers, sobald eine Entscheidung da ist, auch wenn sie erst danach kam. Nachgestellt mit einem Anbieter, der nach dem Abbruch noch antwortet, für „Stoppen“, „Kette beenden“ und Notstopp:

| | vorher (`d8695a76f`) | geprüfter Commit |
| --- | --- | --- |
| Stand des Auftrags | `uncertain:interrupted` | `completed` |
| Veröffentlichte Antworten | 0 | 1 |

- **Folge:** Der Nutzer stoppt, und die Antwort erscheint trotzdem. Eine Weitergabe geht denselben Weg; nach einem einzelnen „Stoppen“ ist die Zustellung nicht pausiert, ein weiterer Agent könnte also beginnen (nur gelesen). Wie oft ein echter Anbieter nach dem Abbruch noch antwortet, ist nicht gemessen.
- **Zur Meldung:** Sie nennt das „Bestand und unverändert“. Das trifft nicht zu, die Lieferung ändert es.
- **Vorschlag:** Nur ein Ergebnis, das vor dem Stopp vorlag (`turn.ended`), schließt gewöhnlich ab; das leistet `cancel` schon. Kommt die Entscheidung danach, endet der Auftrag `canceled`, nichts wird veröffentlicht, und der Anspruch bekommt seine Quittung, damit der Empfänger frei wird. Will der Art-Director es anders, braucht es eine Entscheidung im Plan.

## Fragen aus der Lieferung

1. *Unklaren Ausgang sofort bestätigen statt nach der Frist:* neu, gehört nicht in diese Behebung.
2. *App-Ende mitten im Turn bleibt unklar:* so lassen. Q12 der Inbox sagt, abgebrochene Turns werden unklar und nie still wiederholt.
3. *Entscheidung trotz Stopp:* M2-9.

Der genannte Rest zu Ollama (`permission-required` statt `canceled`) kommt mit AGENT-38, 40 und 41.

## Nachprüfung `4813e030e788357d7c2632fa1c7c7243e36465a4` (`befunde-notstopp-merken`, enthält `9221e6e615821967771043619dbc6c40cc37c18d`)

**Urteil: noch nicht mergebar, nur wegen M2-54, einem wackelnden Test.** M2-9, M2-20 und M2-29 sind im Code weg.

- **M2-9 (E293):** Die alte Probe endet für „Stoppen“, „Kette beenden“ und Notstopp `canceled` ohne Antwort. Was beim Stopp fertig war, schließt gewöhnlich ab. Ein unbestätigtes Ende bleibt unklar.
- **M2-20, M2-29 (agent-inbox/67):** Der Notstopp steht je Stamm in den App-Daten, bis das Journal die Pause trägt; geschrieben wird vor der Meldung. Ein Journal beginnt erst, wenn es danach gesehen hat; unlesbar gilt als gesetzt. Alle fünf Kriterien haben Tests mit echtem Git. Am Code gelesen, keine eigene Probe über einen Neustart.
- **Läufe hier:** 1299 Regeltests, alle Typprüfungen, `quality:static` und `quality:change` grün; 6796 Tests grün, 3 rot, alle vorher bekannt; E2E der Inbox 18 von 18. Nicht geprüft: echte CLIs, Windows, macOS.

### M2-54 (P1, owner improvement): Test fällt manchmal um

`delivery-stop-result.test.ts`, „hält das bei einem Stopp zu beliebiger Zeit“, 2 von 6 Läufen rot. Ist der Auftrag beim Stopp schon `completed`, ist `invalid-transition` richtig, der Test verlangt aber `ok`. In 144 nachgestellten Fällen traf das auf alle drei Abweichungen zu. Vorschlag: `invalid-transition` genau dann zulassen.

### P2, owner improvement

- **M2-49 (schon in `main`):** Endet Minimap zwischen Reservieren und Beginn (`begin` in `dispatch.ts`), bleibt der Empfänger bis zur Frist des Turns belegt. Die gemeldete Häufung (5, 12, 21) kommt nicht aus dieser Änderung: Sie fasst die Stelle nicht an.
- **M2-55:** Hält ein zweiter Minimap-Prozess den Ordner, meldet der Notstopp `ok`; richtig ist `unavailable`. Nur gelesen.
- **M2-56:** Wartete beim Notstopp ein Fenster auf einen inzwischen gelöschten Ordner, meldet jeder weitere `unavailable` bis zum Neustart. Gemeldet von Improvement.

## Nachprüfung `6ace181e4512871a517b5f46e0c5edc56f15604c`

**Urteil: mergebar.** M2-54 ist weg: Der Zufallstest lässt `invalid-transition` nur zu, wenn „Stoppen“ einen schon abgeschlossenen Auftrag trifft, und verlangt dann, dass er abgeschlossen bleibt. Sonst gilt weiter `ok`. Achtmal hintereinander grün. Ein sehr schmales Fenster bleibt, wenn der Auftrag zwischen Ansehen und Stoppen endet; hier nicht vorgekommen.

Läufe auf dem Probe-Merge mit `stand-m2` `84ffeda51`, ohne Konflikt: 1303 Regeltests, alle Typprüfungen, `quality:static` grün; 6386 Tests grün, 3 rot, alle vorher bekannt. Die E2E der Inbox lief auf `4813e030e` (18 von 18); seither ändert sich am eigenen Teil nur der Test.
