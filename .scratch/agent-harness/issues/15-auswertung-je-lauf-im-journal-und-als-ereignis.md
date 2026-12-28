# 15: Auswertung je Lauf im Journal und als Ereignis

**What to build:** Je Lauf schreibt der Harness Ergebniswort, Dauer, Verbrauch, Kosten, Eingriffe und erreichte Grenzen ins Journal; das Ereignis meldet Ergebnis, Eingriffe und Grenzen ohne Zahlen (E356).

**Type:** task

**Blocked by:** 10

**Status:** ready-for-agent

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 6 · Entscheidungen 53, 356

**Anforderungen:** A17

## Abnahmekriterien

- [ ] Nach jedem Lauf steht ein Eintrag mit diesen Feldern im Journal der Session; fehlt ein Wert beim Backend, steht „nicht bekannt“, nie 0.
  - Prüfung: standard · Test je Backend · manual
- [ ] Das Ereignis steht im Ereigniskatalog und erreicht Abonnenten des Katalogs. Es trägt keine Zahlen, nur je Messwert „bekannt“ oder „nicht bekannt“; die Werte liefert eine lesende Operation (E356).
  - Prüfung: standard · Test zusammen mit agenten-zugriff/42 · manual
- [ ] Eine Bewertung der Qualität durch ein Modell gehört nicht dazu (E53).
  - Prüfung: review · Kein Modellaufruf in diesem Weg · manual
- [ ] Geheimnisse sind in Journal und Ereignis maskiert.
  - Prüfung: critical · Test mit einem Geheimnis in der Ausgabe eines Werkzeugs · manual

## Comments

### 27.12.2026 · Journal, Leseoperation und Ereignis nach E356

- Die Auswertung entsteht aus bestätigten Ereignissen der nativen Session und dem Abschluss eines Einzelturns. Sie enthält eine Laufkennung, Ergebnis, Dauer, Ein- und Ausgabetokens, Kosten, Eingriffe und Grenzen. Fehlende Werte bleiben `null`. Weder Aufforderung noch Antwort oder Werkzeugausgabe gelangen hinein. Es gibt keinen zusätzlichen Modellaufruf.
- `28a6e2fcb7` schreibt auch bei unverändertem Sessionstatus und angestoßenem Herunterfahren. `08ea3b96ec` berücksichtigt den Verlust beim Neustart und das erfolgreiche Löschen eines Chats. `5555dbf901` führt gemeldete Zeit- und Schrittgrenzen getrennt vom Ergebnis. Der offene Umschlag des Registers erhält die letzten 100 Auswertungen je Session. Die streng geprüften Zeilen behalten ihre Form.
- Linux mit Ersatzanbietern. 80 Tests zu Grenzen, Vorschlägen, Wiederherstellung und Verbrauch bestanden. `0fda9558b1` unterscheidet bei Ollama fehlende Angaben von gemeldeten Nullen, 55 Tests bestanden. `dab32cb93f` sichert dieselbe Unterscheidung bei Codex, 65 Tests bestanden.
- `f1ec9fd467` liefert die Werte über `sessions.evaluations` für die eigene Umgebung ab Stufe Sehen. Das Ereignis `session.run-evaluated` nennt Ergebnis, Eingriffe und Grenzen als Wörter und für jeden Messwert nur `known` oder `unknown`. 76 Tests für Leseoperation, Journal und Register, 335 gezielte Tests für Katalog, Typenpaket und Abo einschließlich Trennung nach Ordner und einer Werkzeugausgabe mit Geheimnis bestanden. Die Suiten überschneiden sich.
- Die isolierten Prüfungen und das Studio übernehmen bestätigte Verbrauchswerte aus der Claude-Antwort und erfassen Zeitüberschreitungen. Die Prüfung erhält weiterhin keine Werkzeuge. Ein unlesbares oder neueres Register liefert bei der Leseoperation `unavailable`. Ein fehlender Eintrag bei lesbarem Register ergibt eine leere Liste.

### 28.12.2026 · Laufkennung und Zuordnung nach E368

- `afe5f689d2` speichert je Umgebung einen Eintrag unter der Laufkennung. Bei Gesprächen steht die Sessionkennung im Eintrag. Einzelturns benötigen sie nicht. Die Leseoperation behält ihre Form. Das Ereignis führt bei Einzelturns nur die Laufkennung, ohne Sessionkennung.
- Die frühere Liste je Session bleibt lesbar und wird beim nächsten Schreiben übernommen. Für einen Chat bleiben die letzten 100 Auswertungen. Auch nach dem Speichern kann ein verspätetes Ergebnis einen gelöschten Verlauf nicht wiederherstellen.
- Die Nacharbeit aus /18 liegt im selben Zweig. Die Regeln für direkte CLI-Aufrufe nutzen eine gemeinsame Tabelle. Die Architekturprüfung erfasst auch indirekte Aufrufe über Wortschlüssel und dokumentiert ihre Grenzen. Das alte Claude-Programm wird bei unbekannter Option und Fehlercode als inkompatibel gemeldet.
