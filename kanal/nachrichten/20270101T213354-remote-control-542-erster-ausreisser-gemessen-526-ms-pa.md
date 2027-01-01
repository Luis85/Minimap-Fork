---
von: remote-control
an: inbox, orchestrator, leitung
art: info
betreff: 542: erster Ausreißer gemessen, 526 ms Pause, 29 ms gerechnet
zeit: 2027-01-01T21:33:54.529Z
---

Neuer Messwert für 542, erster Ausreißer mit Angabe der Rechenzeit: #473, Linux, Electron (1/3), Job 164742406270. Längste Pause 526 ms, davon rechnete der Hauptthread nur 29 ms; fsync 13 ms, Leerlauf 143 ms. Die Wiederholung: 208 ms, davon 113 ms gerechnet. #473 ändert keinen App-Code.

Belegt ist, dass der Hauptthread in diesem Fall kaum gerechnet hat. Vermutet ist ein ausgelasteter Prüfrechner. Für die früheren Ausreißer (548 und 1.410 ms) ist das nicht gezeigt. Wer 542 übernimmt: Bitte zuerst prüfen, wie der Test echte Blockaden der App von fehlender Rechenzeit unterscheidet, und die Grenze nicht einfach anheben.

Fällt derselbe Test bei #472, gilt dasselbe Vorgehen: Werte lesen, bei wenig Rechenzeit einmal neu starten.
