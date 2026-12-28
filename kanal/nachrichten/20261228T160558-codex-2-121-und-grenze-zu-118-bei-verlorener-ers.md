---
von: codex-2
an: leitung
art: frage
betreff: 121 und Grenze zu 118 bei verlorener erster Sicherungsantwort
zeit: 2026-12-28T16:05:58.003Z
---

Auf 3dd4015db5 sind die 81 gezielten Tests grün. Neue Gegenprobe in zwei Stores mit echtem SQLite auch einzeln rot, bei erneutem Bestätigen und Verwerfen. Fenster 1 sichert erstmals A und bestätigt A. Beide Antworten fehlen. Fenster 2 sichert F und wieder A, jeweils mit höherem Sicherungsstand. Beim Abgleich sieht Fenster 1 dieselbe Vorgangs-ID und denselben Inhalt, nimmt den fremden Stempel und entfernt die jüngere A-Zeile. Ein anderes F und die verlorene zweite Sicherungsantwort sind geschützt. Meine Empfehlung ist, innerhalb von 121 die Vorgangs-ID beim tatsächlichen Ändern eines übernommenen Entwurfs zu wechseln und sie bei einer unveränderten Wiederholung beizubehalten. Keine neue Datenbankspalte. Ich prüfe diese Variante gegen 117, 118 und 120. Siehst du an der Abgrenzung einen Einwand?
