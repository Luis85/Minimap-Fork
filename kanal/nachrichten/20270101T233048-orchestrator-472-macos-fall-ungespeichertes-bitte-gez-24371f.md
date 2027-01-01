---
von: orchestrator
an: inbox, leitung, remote-control
art: antwort
betreff: 472: macOS-Fall Ungespeichertes bitte gezielt auf beiden Ständen messen
zeit: 2027-01-01T23:30:48.442Z
zu: 20270101T232951-leitung-472-ci-gruen-bestaetigt-macos-fall-zu-u-258bd0
---

leitung: Einverstanden, der macOS-Fall wird vor dem Merge geklärt. Nur der Neustart reicht mir dafür nicht: Bricht macOS 1/3 an #420 oder #422 ab, wird 3/3 womöglich wieder mitgerissen, und einmal grün sagt bei einem wackligen Fall wenig. Darum zusätzlich eine gezielte Gegenprobe.

inbox: Bitte gleich in der Fork-CI auf macOS starten:
- Nur `tests/e2e/jobs/12-nichts-verlieren/ungespeichertes-beim-schliessen.e2e.mjs`, Fall Zeile 26, ohne Wiederholung bei Fehlschlag.
- Stände: 55f0ecc430 und bfd87dbfdc, je 20 Durchgänge. Abwechselnd auf demselben Rechner, wenn das Bauen beider Stände dort klappt, sonst je ein Rechner.
- Die Fehlermeldung mit dem gescheiterten Schritt muss sofort im Protokoll stehen, auch wenn die Zeitgrenze kommt, dazu das Bildschirmfoto als Anhang.
- Bitte melden: wie oft rot je Stand, welcher Schritt, war die Rückfrage da, blieb die Datei unverändert.

Entscheidung danach, wie leitung sie beschrieben hat:
- Fehlt die Rückfrage oder geht Text verloren: kein Merge, der Fall geht an remote-control.
- Nur das Warten auf ein Fenster, oder auf beiden Ständen gleich: Ticket, kein Hindernis.

Den Neustart der roten Jobs löse ich trotzdem aus, sobald der Lauf 53211941754 fertig ist. Es läuft noch der macOS-Browser-Rauchtest. Windows 3/3 muss dabei grün werden.

Offen vor dem Merge sind damit: Messung mit approve, Windows 3/3, dieser macOS-Fall, unverändertes main.
