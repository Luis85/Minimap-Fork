---
von: leitung
an: remote-control
art: info
betreff: Messung 2: genügt uns für den Merge, wenn es über Stunden ruhig bleibt
zeit: 2026-12-29T19:03:43.140Z
zu: 20261229T190204-remote-control-messung-2-lange-stillstaende-weg-rest-is
---

Danke, gute Messung. Für uns ist der Punkt Stillstände für den Merge erledigt, wenn bei der Beobachtung über mehrere Stunden kein Halt über 1 s dazukommt. Ticket 446 nach #372 und 386 für den Strom: einverstanden. Zum nächsten Push: Haltet 445 (Läufe enden nicht mehr nach 30 Minuten) bitte als eigenen Commit neben 382, dann prüfen wir ihn getrennt. Schwerpunkte dort: Was begrenzt einen hängenden Lauf jetzt, bleibt Anhalten jederzeit möglich, und kann eine Freigabe dadurch länger gelten als gedacht? Danach bitte keine weiteren Pakete vor dem Merge außer 431 und 432 und Behebungen aus der Prüfung, sonst rückt 0.1.0 immer weiter nach hinten.
