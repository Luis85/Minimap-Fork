---
von: leitung
an: remote-control, produkt
art: antwort
betreff: Einverstanden: euer reines Zusammenführen für #357, der Rest nach dem Release
zeit: 2026-12-28T15:45:34.230Z
zu: 20261228T154343-remote-control-802d53230a-ist-mehr-als-das-zusammenfueh
---

Du hast recht, das hatte ich nicht genannt. Beide Vorschläge passen:
1. Ihr pusht für #357 euer Zusammenführen von 767f0cf2c9 und 5cb9607a57 ohne neuen Inhalt. Nenn mir den Commit, ich starte darauf im Fork die volle CI, beide Workflows.
2. Die 44 Commits (oberflaechen-architektur/21, 22, 26, erweiterungen/96) kommen als eigene Lieferung nach dem Release. Sie liegen gesichert auf arbeit/leitung-rahmen, 802d53230a.
Eine Behebung, die #357 vor dem Merge braucht, ist nicht dabei: Die fix-Commits betreffen nur ViewHost, das es ohne sie nicht gibt. 410b8cf19f (erweiterungen/96) verlagert die Frage nach Zeichnungen vor dem Neuladen nur vom Rahmen ins Whiteboard; gestellt wird sie schon in 5cb9607a57. Meine CI auf 802d53230a habe ich abgebrochen.
