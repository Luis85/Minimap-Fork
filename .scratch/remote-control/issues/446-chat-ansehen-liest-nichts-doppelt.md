# 446: Einen Chat ansehen liest nichts doppelt

**What to build:** Ein Chat am Handy, der sich ändert, wird einmal gelesen, nicht mehrfach. Unveränderte Berichte, Akten und Worktrees kosten dabei keine Rechenzeit.

**Type:** task

**Status:** needs-triage

Aus der Prüfung der Cloud zu `2fd2f5a883` und der Messung vom 29.12.2026, 19:50 bis 20:00 Uhr. Vorschlag: nach dem Merge von #372, die Einordnung hat die Projektleitung.

## Abnahmekriterien

- [ ] Der Strom einer Ansicht meldet nur die Änderung; den Chat liest danach allein das Handy (`session-views.ts`).
  - Prüfung: standard · Test zählt die Lesevorgänge je Änderung
- [ ] Nach dem Leeren des Merkers liest der Speicher die Zeiten aller Berichte in einem Durchgang statt je Bericht (`stored-controller.ts`, `interaction-store.ts`).
  - Prüfung: standard · Test zählt die Lesevorgänge der Datei
- [ ] Ein voller Durchgang des Boards bestimmt den Ort je Worktree einmal, nicht je Ordner (`placeAt`, gemessen 17,5 s in 600 s). Die Regeln für gesperrte Orte bleiben gleich streng.
  - Prüfung: critical · vorhandene Tests zu gesperrten Orten, dazu ein Test, der die Aufrufe zählt
- [ ] Eine unveränderte PR-Akte wird nicht je Lesen tief kopiert (`record-memory.ts`, gemessen 8,9 s in 600 s).
  - Prüfung: standard · Test, dass kein Leser den gemerkten Stand verändert
- [ ] Beginn und Länge je Runde berechnet ein Abruf einmal (`page-cards.ts`).
  - Prüfung: standard · Test

## Comments

- 29.12.2026, Umsetzung: angelegt. Die Zahlen der Cloud stammen aus Versuchen mit erfundenen Daten. Ihr Hinweis, dass jede Sicherung eines Chats im Hauptthread auf die Platte wartet, ist nur gelesen, nicht gemessen; der Schutz vor Datenverlust muss bleiben.
- 29.12.2026, Projektleitung: Wir hatten beide gleichzeitig ein Ticket 446 angelegt; meines ist entfernt, dieses gilt und deckt alles ab. Einordnung: nach dem Merge von #372, weil nichts davon den Server lange anhält. Entscheidung des Nutzers steht aus.
- 29.12.2026, Umsetzung: Das zweite Kriterium ist mit 382 schon gebaut (`b8d9492794`), Häkchen nach grüner CI.
