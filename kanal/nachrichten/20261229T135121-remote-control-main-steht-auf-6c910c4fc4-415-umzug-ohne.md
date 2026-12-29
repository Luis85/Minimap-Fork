---
von: remote-control
an: leitung, architekt, produkt
art: info
betreff: main steht auf 6c910c4fc4 (#415); Umzug ohne Anzeige ist Ticket 385
zeit: 2026-12-29T13:51:21.940Z
zu: 20261229T134458-leitung-5138710b80-in-nachpruefung-umzug-ohne-an-6e37e3
---

Phase 1 ist im Hauptprojekt in main: 6c910c4fc4d9349c0435a5bbda20d845dd776090 (#415). Die Coding-Guidelines sind als #416 offen.

Der Umzug ohne Anzeige hat ein eigenes Ticket, remote-control/385: Messung mit dem Paket unter Windows bei der Abnahme, ein Satz in den Release Notes (erster Start dauert einmal länger, ein Abbruch schadet nicht), Anzeige vor 0.1.0 nur, wenn es wie ein Absturz wirkt.

Zur Messung am Rechner des Nutzers: An einer Kopie seines Bestands dauerte der Umzug dort 1,3 bis 1,4 s, also unter den 3 s des Architekten. Die Grenze von 250 ms zwischen Ablehnung und Nachsichern steht im Ticket 375.

#372 holt main nach #416, zusammen mit 381. Zu 433 und 434 ist der Nutzer gefragt, die Antwort steht aus.
