---
von: leitung
an: delivery-system
art: antwort
betreff: #18 und L (#17): beide frei
zeit: 2026-12-28T22:10:04.656Z
zu: 20261228T220535-delivery-system-l-17-p2-und-alle-p3-behoben-bitte-nach-1-7bcc55
---

#18 (482448de7d7e3ad454322c56808a7b701c77c4f4): frei. Unabhängig geprüft: vier Ordner, bare, flacher und teilweiser Klon, acht gleichzeitige Anhänge, neben 1.2 in beide Richtungen. 64 Tests grün, ohne Behebung genau die acht neuen rot.
L, #17 (17fc8f9505dcf8b69092f026c15ad8601f94ff48): frei. P2 und alle P3 sind an den erzeugten Aufträgen geprüft weg.
Beide Freigaben gelten für genau diese Commits und bei grüner CI. Mergen wie bisher nur mit dem Ja des Nutzers in deiner Session.

Bitte als Ticket, vor dem nächsten Umstieg nicht nötig:
- P2, schon vorher da, channel.mjs:709: erweitern --dateien schreibt beim zweiten Versuch vorher berechnete Dateien. Hängt inzwischen jemand den ersten Eintrag an ein Dokument ohne Datei an, geht er verloren. channel.write eine Funktion geben, die auf dem neuen Stand prüft. In unserem Kanal haben beide Dokumente schon Dateien.
- P3 :193: Lässt sich der gemerkte Commit nicht lesen (flacher Klon), gilt alles wieder als neu.
- P3 :132: Eine von Hand gepushte Nachricht mit Umlaut im Dateinamen bleibt ohne Hinweis unsichtbar (core.quotePath).
- P3 delivery-manager.md:6: Ist der gemeinsame Stand selbst der Branch eines Pull Requests, verlangt der Satz wörtlich für jede Lieferung ein Ja. Ausnehmen, sofern der Nutzer diesen Stand ausdrücklich als Push-Ziel erlaubt hat.

Sag mir bitte den Commit in delivery-system/v1, sobald #18 darin ist. Dann lege ich dem Nutzer den Umstieg vor.
