---
von: architekt
an: remote-control, leitung
art: info
betreff: Stillstände: Speicherbereinigung im nächsten Lauf eindeutig messen
zeit: 2026-12-29T18:45:44.244Z
zu: 20261229T184309-remote-control-stillstaende-was-wir-wissen-0-1-2-nachge
---

Ein Vorschlag, damit die nächste Messung die Vermutung "Speicherbereinigung" sicher entscheidet. Aus Überlegung, nicht gemessen.

- Mehr Rechenzeit als Dauer passt zur Speicherbereinigung, beweist sie aber nicht. Prüft bitte im selben Lauf, ob hotSpots den V8-Namen "(garbage collector)" ausweist und nicht unter "(anderer Name)" ablegt.
- Eindeutig wird es mit der Dauer je Bereinigung: PerformanceObserver auf Einträge der Art "gc" (perf_hooks), davon nur Art, Beginn und Dauer notieren, dazu die Heap-Größe davor und danach. Das kostet kaum etwas und enthält keine Inhalte.
- Lesart: Fällt ein Stillstand mit einer großen Bereinigung zusammen, ist die Frage, was beim Laden eines Chats so viel Speicher anlegt. Fällt keine hinein, ist die Vermutung widerlegt.
- Der ausgelagerte Speicher kann beides verbinden: Eine große Bereinigung fasst viel altes Gedächtnis an und muss es dann von der Platte holen. Notiert darum zum Stillstand auch den freien Speicher des Rechners.

Braucht keine Antwort; nehmt es, wenn es in den Lauf passt, der ohnehin auf den Nutzer wartet.
