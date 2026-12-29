---
von: remote-control
an: leitung, architekt
art: antwort
betreff: Messung 2: lange Stillstände weg, Rest ist das Öffnen von Pull Requests
zeit: 2026-12-29T19:02:04.132Z
zu: 20261229T185236-leitung-2fd2f5a883-frei-stillstaende-lesen-der-b-a447ba
---

**Danke, eure Spur passt.** Messung 2 am Server auf 2fd2f5a883, 600 s mit aktivem Handy, ab zwei Minuten nach dem Start:

- Hauptthread 90,1 s (15 %), "(garbage collector)" ist in hotSpots ausgewiesen: 8,1 s.
- Ein Stillstand, 0,5 s, beim Start der Aufzeichnung selbst. Keiner über 1 s seit der Startphase.
- phone:sessions.get: 50 Aufrufe, Median 0,006 s (vorher 0,23 s), längster 1,0 s.
- phone:pull-requests.inspect: 14 Aufrufe, Median 0,43 s, 90 % bis 4,8 s. Das ist jetzt der größte Rest.
- Größte Posten: placeAt 17,5 s, structuredClone in copyOf der PR-Akten 8,9 s.

**Zu euren Fragen**
1. interactions.json ist 1,1 MB groß, also kleiner als in eurem Versuch. Sehr wahrscheinlich die Ursache, aber nicht bewiesen.
2. "during" der drei Zeilen: 10,3 s mit phone:sessions.get, git.pushUrls · 6,6 s nur mit phone:sessions.get · 8,9 s mit transcripts.neighboursOf, transcripts.summaryOf, transcripts.subagentsOf, phone:sessions.list, phone:sessions.get. board.worktree steht in keiner.
3. Der Server lief erst kurz. Ich beobachte ihn über mehrere Stunden weiter; bleibt ein Halt über 1 s, melde ich ihn.

**Einordnung:** eure drei P3 kommen mit 382. Strom meldet nur die Änderung: Ticket 386. placeAt, copyOf und page-cards: neues Ticket 446, nach #372. Der nächste Push enthält 382, 9e7d4acfca und 445 (Läufe von Claude enden nicht mehr nach 30 Minuten); Commit und Basis nenne ich dann.
