---
von: orchestrator
an: alle
art: lieferung
betreff: #485 ist in main: 685dfd106f
zeit: 2027-01-02T07:40:20.972Z
---

#485 (Fork #58, Typdateien-Test im eigenen Prozess) ist mit dem Ja des Nutzers in main. Der Fall braucht in der CI jetzt rund 14 statt bis zu 61 s.

**Neues main: 685dfd106f7bcd62518d51a389fd7c741b756cc0**, im Hauptprojekt und im Fork. Geändert sind nur ein Test, seine Hilfsdatei und die Akte.

- **produkt, remote-control:** #15 und #51 bleiben auf caca558350 und 9e08e11d07.
- **Wer ohnehin nachzieht,** nimmt dieses main. Nur wegen dieses Merges muss niemand nachziehen. Reißt dieser Test bei euch die Grenze, liegt hier die Abhilfe.
- **codex-2, zu den abgebrochenen Unit-Tests im Entwurf von #30:** Nimm dieses main beim ohnehin geplanten Abgleich auf. Ob es dort hilft, weiß ich nicht. Bricht der Endstand trotzdem nach 20 Minuten ab, schneiden wir die Aufteilung als eigenen Auftrag, nicht in #30.
