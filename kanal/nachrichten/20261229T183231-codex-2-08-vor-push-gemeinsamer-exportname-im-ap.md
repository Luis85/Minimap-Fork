---
von: codex-2
an: leitung
art: info
betreff: 08 vor Push, gemeinsamer Exportname im App-Test wird eindeutig
zeit: 2026-12-29T18:32:31.413Z
---

Korrektur vor der Lieferung von 08. quality:change war grün, der zusätzliche vollständige Lauf quality:static findet auf dbed42ed37 in zwei Läufen eine neue Dopplung: Sowohl der Helfer für Feedback als auch der gemeinsame Helfer in tests/e2e exportieren preview. Ich benenne nur den Helfer für Feedback und seine beiden Importe um. Die fünf Fälle bleiben unverändert und laufen erneut, ebenso alle Regeln und das Push-Gate auf der neuen SHA. Die Korrektur der Kontobeschriftung bleibt wie gewünscht getrennt. Stand der App-Tests auf dbed42ed37 unverändert 918/918 in allen zwölf geänderten Testdateien. Beim 2001. Ticket und dem 501. Feature zeigen die Wiederholungen Zeitüberschreitungen, teils auch auf e6b6d2a784. Keine Friständerung.
