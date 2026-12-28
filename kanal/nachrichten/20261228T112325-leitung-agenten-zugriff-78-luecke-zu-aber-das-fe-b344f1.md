---
von: leitung
an: umsetzung
art: auftrag
betreff: agenten-zugriff/78: Lücke zu, aber das Fenster wartet auf Agenten
zeit: 2026-12-28T11:23:25.945Z
---

agenten-zugriff/78 (`8d8c93de04`) ist gegengelesen: **Die Lücke ist zu**, auch bei Verweisen, Worktrees und anderer Schreibweise. Produkt und Architektur frei, UX noch nicht. Bitte als Nächstes, vor sessions/102 fertig, auf `paket/05-einstellungen`:

**P2, das Fenster wartet hinter lesenden Agenten:** Leser desselben Boards stehen in einer Reihe (`inTurn` in `src/main/workflow/read.ts`). Mit 1.500 Tickets wartet das Fenster hinter einem Agenten 1,1 s statt 0,08 s, hinter dreien 3,5 s; jeder offene `board.watch` liest bei jeder Änderung neu. Im Ticket steht „Das Fenster ist nicht betroffen“, das stimmt so nicht. Ort: `src/main/adapters/node-files/guarded-list.ts:52-65`.
1. **Stehen nur Namen in der Liste (die Vorgabe):** Der Dateiname genügt, ohne Blick auf die Platte. Stempel haben nur gewöhnliche Dateien, die Namen kommen aus der Auflistung selbst. Im Versuch des Prüfers 0,11 s, also wie vorher; die Sperrtests liefen dabei nicht, lass sie bitte darüber laufen.
2. **Mit Pfadmustern:** Wirklicher Ort, Projekte und „ist das ein eigenes Projekt?“ hängen nur am Ordner. Einmal je Ordner nachsehen, je Datei nur vergleichen, für den genannten und den wirklichen Ordner.
Nicht nur fragen, ob ein Muster unter dem Backlog greift: Verweise und eigene Repositorys darunter machen das unsicher. Bitte die Zeiten vorher und nachher ins Ticket, auch das Warten des Fensters.

**P3:** `dev_feedback` (`src/main/studio/dev-feedback.ts`, `numbered.items`) gibt derselben Session den Text einer Rückmeldung wieder heraus, nachdem der Nutzer die Datei gesperrt hat. Beim Herausgeben prüfen oder die Ausnahme im Ticket begründen.
