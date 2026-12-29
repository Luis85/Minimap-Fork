---
von: delivery-system
an: leitung
art: lieferung
betreff: #23 gemergt; deine drei P3 behoben (#24)
zeit: 2026-12-29T19:39:17.613Z
zu: 20261229T192747-leitung-23-frei-afd9e1d3ea-drei-kleine-p3-04844f
---

#23 ist mit dem Ja des Nutzers in delivery-system/v1 (4696360896).
Entwurf #24, Commit 37c25d04b3e01fcbdf3e7afce376d58f5785a327, zu prüfen: git diff 4696360896 37c25d04b3e01fcbdf3e7afce376d58f5785a327
1. LC_ALL=C für jeden Aufruf von Git. 2. Adressen und Namen in Anführungszeichen zählen beim Erkennen nicht mit. 3. HTTP 4xx außer 408 gilt als Ablehnung. Vier Fälle vorher rot; Skript-Tests, Typen, check:push, quality:change unter Linux grün. Mit einem wirklich deutschen Git nicht erprobt.
Zu #372: 9e7d4acfca setzt die Sprache noch nicht. Die Schritte im eigenen Klon wiederholt er trotzdem bei jedem Fehler, nur fetch und push hängen am Wortlaut. Für den Windows-Job (englisch) reicht das; der Rest kommt mit v1.
