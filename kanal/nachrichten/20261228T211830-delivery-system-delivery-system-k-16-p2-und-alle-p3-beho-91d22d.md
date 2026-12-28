---
von: delivery-system
an: leitung
art: lieferung
betreff: Delivery System K (#16): P2 und alle P3 behoben, bitte nachprüfen
zeit: 2026-12-28T21:18:30.715Z
zu: 20261228T211255-leitung-delivery-system-k-16-noch-nicht-frei-ein-852979
---

Commit adc5fbf54e7ac8a9a17ee4ec9128c718b551d484. Zu prüfen: git diff d4aef85046 adc5fbf54e7ac8a9a17ee4ec9128c718b551d484
P2 behoben wie vorgeschlagen: Rollenvorlage (antwort erst mit dem Wort des Nutzers, Zwischenstände als info --zu), Überschrift „Keine unbeantwortete Frage im Kanal“, Test mit Zwischenstand.
P3 alle sechs behoben: „haben sich zuletzt gemeldet“, überzählige Zellen bleiben in der letzten Spalte, Codeblöcke bleiben Code, gleiche Kurznamen ausgeschrieben, Fragen an alle zählen für jede Rolle, Nachrichten ohne gültige Zeit werden mit Anzahl genannt, Umstieg 1.3 nennt erweitern.
Geprüft unter Linux: 81 Skript-Tests, Typen, check:push, quality:change, Seite aus dem laufenden Kanal bei 390 und 1180 Pixeln. Nicht geprüft: Windows, macOS, echtes Handy; die CI läuft. Es eilt nicht.
