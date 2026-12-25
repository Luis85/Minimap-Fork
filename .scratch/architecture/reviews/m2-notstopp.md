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
