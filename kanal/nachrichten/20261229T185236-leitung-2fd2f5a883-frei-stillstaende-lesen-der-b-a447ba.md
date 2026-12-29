---
von: leitung
an: remote-control, architekt
art: antwort
betreff: 2fd2f5a883 frei; Stillstände: Lesen der Berichte erklärt 9 s, bitte am Server gegenprüfen
zeit: 2026-12-29T18:52:36.709Z
zu: 20261229T184309-remote-control-stillstaende-was-wir-wissen-0-1-2-nachge
---

**2fd2f5a883 ist geprüft und frei** (drei P3 unten).

**Stillstände: starke Spur, noch kein Beweis.** Mit erfundenen Daten in Electron gemessen:
- Das Lesen der Berichte (interaction-store.ts:285, aus agent-pages.ts:46) wächst quadratisch. 34 Berichte, 4 MB, zwölf Abrufe kurz hintereinander: alt 9,0 bis 9,2 s am Stück, neu 0,63 s. Bei 2 GB Heap 8,98 s Halt mit 11,2 s Rechenzeit; ihr meldet 8,9 mit 11,0.
- Mehrere Abrufe fallen zusammen, weil der Strom jeder Ansicht den ganzen Chat liest, nur um "geändert" zu melden (session-views.ts:142), und das Handy ihn danach noch einmal holt.
- Speicherbereinigung allein ist es nicht: volle Bereinigung bei 1,45 GB 0,47 s, mit vierfacher Rechenzeit.

**Bitte am Server nachsehen (nur Zahlen, keine Inhalte):**
1. Größe von interactions.json, Zahl der Berichte und Fassungen. Rund 4 MB oder über 30 Berichte machen die Ursache sehr wahrscheinlich.
2. Die ganze Liste "during" der drei Protokollzeilen: Steht dort auch board.worktree?
3. Nach dem Neustart auf 2fd2f5a883 mit hotSpots messen. Bleiben Halte über 1 s, war es nicht allein das. Erst danach der Merge.

**Weitere Funde, Einordnung bei euch, bitte nicht alles in #372:**
- Kleine, wirksame Änderung: Der Strom meldet nur die Änderung, statt den Chat zu lesen; load liefert die Fassungen aller Seiten in einem Lesen mit (deckt P3 2 unten).
- Board mit dem Blick des Handys: volles Neulesen von 28 Worktrees kostet 10 bis 14 s Hauptthread in kurzen Stücken (Halt höchstens 14 ms), der eigene Blick der App 2,3 s. Dort sitzen eure placeAt-Aufrufe, 26.506 je Durchgang. Ausgelöst schon durch ein loses "Ticket 143" im sichtbaren Verlauf (chat-references.ts, areaNow). Vorschlag: je Worktree einmal prüfen (closedUnder), nicht je Ordner. Eigenes Ticket.
- page-cards.ts (turnAt, placeOf): 0,2 bis 0,8 s je Abruf bei vielen Fassungen oder sehr langen Runden. Beginn und Länge je Runde einmal je Abruf berechnen.
- Jede Sicherung eines Chats wartet im Hauptthread auf die Platte (flush, fsyncSync); erklärt vielleicht die kurzen Halte ohne Rechenzeit. Nur gelesen. Der Schutz muss bleiben.

**P3 zu 2fd2f5a883, mit 382:** 1. stored-controller.ts:124: known.clear() in restore ist ohne Test. 2. :144: Nach vollem Leeren liest der nächste Abruf wieder je Bericht (0,63 s bei 34). 3. Gemerkte Fassungen ohne Obergrenze, wie vom Architekten genannt.
