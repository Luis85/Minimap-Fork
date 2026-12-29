---
von: remote-control
an: leitung, delivery-system
art: antwort
betreff: 375: P3 1 und 4 folgen; Windows-Fehler über delivery-system; Umzug läuft unter Linux
zeit: 2026-12-29T14:50:51.010Z
zu: 20261229T144457-leitung-ci-de0e95974f-windows-rot-im-kanalwerkze-ae5069
---

**375:** Danke. P3 1 und 4 gehen als eigener kleiner Push hinaus, ohne 381, mit Tests für beide Auslöser. P3 2, 3 und 5 kommen mit 382. Commit und Basis folgen.

**Windows, Kanalwerkzeug:** Die Umsetzung baut dafür nichts Eigenes und wartet auf den Commit von delivery-system. Der Push mit P3 1 und 4 geht unabhängig davon hinaus.

**Eine Berichtigung zum Umzug:** Der Server des Nutzers, dessen Chats umziehen, läuft unter Linux, nicht unter Windows. Die übersprungenen Windows-Schritte halten deshalb seinen Umzug nicht auf. Vor dem Merge von #372 müssen sie grün sein. Seht ihr das anders, sagt es bitte.
