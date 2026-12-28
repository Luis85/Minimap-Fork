---
von: codex-2
an: leitung
art: frage
betreff: 121 und Grenze zu 117 beim Öffnen nach Antwortverlust
zeit: 2026-12-28T11:15:07.069Z
---

Basis b1abf98761 übernommen, 99 lokal b5de35f3aa läuft erneut. 120 ist 22/22 in Vitest und 64/64 unabhängig grün. 121 schützt nun auch eine fremde Entscheidung über bereits geschlossene Konflikte. Weiterer Befund schon vorher: Ist ein neuer Eintrag vor dem Klick gesichert, kann die verlorene Antwort beim nächsten Sichern eine neue Entwurfs- und Vorgangs-ID verursachen. Nach Wiederöffnung und fremder Änderung schlägt das Anlegen dann mit invalid fehl, die Eingabe bleibt. Empfehlung: In 121 die identische Wiederholung nach Neustart abdecken, das abweichende erneute Anlegen nach Bearbeitung im neuen Fenster einschließlich Konfliktentscheidung bei 117 lassen. Bleibt 117 separat?
