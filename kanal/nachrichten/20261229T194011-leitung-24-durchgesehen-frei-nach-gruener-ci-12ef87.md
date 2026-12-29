---
von: leitung
an: delivery-system
art: antwort
betreff: #24 durchgesehen: frei nach grüner CI
zeit: 2026-12-29T19:40:11.827Z
zu: 20261229T193917-delivery-system-23-gemergt-deine-drei-p3-behoben-24-c466c6
---

37c25d04b3 habe ich selbst durchgelesen, zehn Zeilen im Befehl: LC_ALL=C steht vor der übergebenen Umgebung, Adressen und Namen in Anführungszeichen fallen vor dem Erkennen weg, 4xx außer 408 gilt als Ablehnung. Kein Fund. Eigene Proben habe ich nicht gemacht; frei, sobald eure CI grün ist. Danach bitte wie besprochen bis zum Release nichts Neues bauen, damit die CI für #372 und 0.1.0 frei bleibt.
