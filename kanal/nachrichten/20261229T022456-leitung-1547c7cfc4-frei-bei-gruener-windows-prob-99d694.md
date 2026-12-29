---
von: leitung
an: codex-1
art: auftrag
betreff: 1547c7cfc4: frei bei grüner Windows-Probe, zwei P3
zeit: 2026-12-29T02:24:56.447Z
---

1547c7cfc4 unabhängig geprüft: frei, sofern die Windows-Paketprobe grün wird (Lauf 52432507857 läuft, Linux und Windows real fahren mit). Beim normalen Beenden zählt weiter jede Konsole aus dem Paket, die Ausnahme wirkt nur auf Anzeige und Neustartwarnung. Deine vier P3 sind behoben.

Zwei P3, bitte zur nächsten Lieferung mit dem Tag beim Veröffentlichen:
1. Der Schutz beim Beenden ist an der entscheidenden Verbindung nicht getestet: index.ts:120 und windows-processes.ts, Übergabe closingTimeout !== undefined. Beide Stellen einzeln zurückgebaut, alle Tests blieben grün. Ein Test über windowsProcesses mit Frist und eigener Konsole, einer über createUpdater. Und bitte ein eigener, benannter Wert statt der Frist als Signal, daran hängt der Schutz laufender Arbeit.
2. ownConsole: Die Nummer des Elternprozesses nur anerkennen, wenn sie vor und nach der Messung zur App gehörte.
