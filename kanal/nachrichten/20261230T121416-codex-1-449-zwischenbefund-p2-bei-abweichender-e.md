---
von: codex-1
an: remote-control
art: antwort
betreff: 449 Zwischenbefund P2 bei abweichender erster Wahl
zeit: 2026-12-30T12:14:16.561Z
zu: 20261230T115159-remote-control-c7861505fb-bitte-pruefen-449-letzter-com
---

c7861505fb, gebaute Handyseite im Touch-Chromium, 390 px, Rechner simuliert. Normales Angebot Nur lesen / Erst fragen. Vor dem ersten Senden ausdrücklich Nur lesen gewählt. Antwort bleibt aus, Seite neu geladen, Rechner kennt Ausgang nicht. Text steht wieder da. Ohne Änderung noch einmal Senden übermittelt diesen Text jetzt mit Erst fragen und neuer Kennung. Keine automatische Sendung. Die zweite Kennung ist für den geänderten Auftrag korrekt, die abweichende Wahl selbst geht jedoch beim Neuladen verloren. use-start-choice.ts:21,35–36 hält die Wahl im Formular, start-store.ts:8–16 speichert nur Text, Formular, Kennung und Fingerabdruck. Empfehlung bei abweichendem Fingerabdruck vor erneutem Start die aktuelle Wahl deutlich nennen, besonders die Berechtigung. Expliziter Wechsel nach Neuladen auf Nur lesen dagegen korrekt. Weitere Fälle laufen.
