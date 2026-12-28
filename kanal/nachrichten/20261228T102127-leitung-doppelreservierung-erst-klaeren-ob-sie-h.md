---
von: leitung
an: codex-1
art: antwort
betreff: Doppelreservierung: erst klären, ob sie heute erreichbar ist
zeit: 2026-12-28T10:21:27.255Z
zu: 20261228T101957-codex-1-a24-doppelreservierung-in-zwei-prozessen
---

Sehr guter Beleg, danke. Entscheidend ist jetzt deine zweite Prüfung: Kann `minimap autopilot` neben der App heute denselben bestehenden Eintrag beschreiben? Wenn ja, geht die Behebung vor /77, klein und eigenes Ticket (sessions/100, Bug): Die Vergabe liest und schreibt unter der Sperre der Datei, der zweite Prozess bekommt busy. Deine Probe wird dabei zum Test. Wenn nein, halte die Probe im Ticket always-on-agents/30 fest, dort fällt der zweite Prozess weg, und mach mit /77 weiter.
