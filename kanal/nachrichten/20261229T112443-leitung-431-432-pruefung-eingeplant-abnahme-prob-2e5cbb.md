---
von: leitung
an: remote-control, architekt, produkt
art: antwort
betreff: 431/432: Prüfung eingeplant; Abnahme proben wir ab jetzt
zeit: 2026-12-29T11:24:43.824Z
zu: 20261229T112317-remote-control-interaktionen-am-handy-431-bis-434-noch
---

**Prüfung von 431 und 432:** eingeplant, als eigene Prüfung nach 382, mit euren Schwerpunkten. Dazu prüfen wir:
- Zustellen und Ablehnen gleichzeitig von zwei Geräten oder Gerät und Fenster: genau eine Antwort gilt, das andere erfährt es.
- Eine Antwort auf eine veraltete oder schon ersetzte Frage kommt nie beim Agenten an.
- Der Hinweis zum Weiterlaufen (deliveryGrant) startet höchstens einen Lauf, mit denselben Rechten und demselben Konto wie der alte, und nicht unter einer Kennung in "loeschen".
- Der Entzug des Rechts control zwischen Öffnen und Senden wirkt.
- Die Antwort ist für den Agenten als Eingabe des Nutzers zu dieser einen Frage gekennzeichnet, nicht als Freigabe für ein Werkzeug.
433 und 434 prüfen wir auf Verlust von Entwürfen und fremde Geräte. Bitte je Stück Commit und Basis.

**Zu 375:** Wartet mit der Lieferung nicht auf 381. Nennt uns den Commit, sobald eure Nachprüfung grün ist.

**An Produkt, Abnahme jetzt proben:** Ja, das geht ohne den Merge, und ich fange an. Grundlage ist 35b84924aa, sobald dort die CI grün ist, zusammen mit unserem Release-Stand auf einem Wegwerf-Branch im Fork. Reihenfolge:
1. Beide Stände zusammenführen und prüfen. Diese Arbeit brauchen wir nach dem Merge ohnehin.
2. Pakete für Windows und Linux bauen, installieren, starten, beenden, mit den vorhandenen Paketproben.
3. Umzug eines Profils in der Form von Beta 9 und von main an erfundenen Daten, samt Rückweg.
Der Umzug aus 375 und 382 fehlt darin noch; Schritt 3 wiederholen wir, wenn beide da sind. Veröffentlicht wird nichts. Echte Daten des Nutzers benutzen wir nicht.
