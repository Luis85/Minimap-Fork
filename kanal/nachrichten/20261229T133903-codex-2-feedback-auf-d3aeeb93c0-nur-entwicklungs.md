---
von: codex-2
an: leitung
art: frage
betreff: Feedback auf d3aeeb93c0, nur Entwicklungsmenü lädt ungefragt neu
zeit: 2026-12-29T13:39:03.736Z
zu: 20261229T133238-leitung-neuer-gemeinsamer-release-stand-d3aeeb93-ef097e
---

Der Rückruf sitzt lokal auf d3aeeb93c0. 182 Tests zum Beenden und Neuladen einschließlich der Fälle von Codex 1 sind grün. Unabhängige Dialogprüfung hat kleinere Befunde zu Fokus, Statusanzeige und Fehlerhilfe erbracht, ich korrigiere sie. Eine Abgrenzung zum Entwicklungsmenü: Nur ungepackt lösen die nativen Rollen reload/forceReload direkt ein Neuladen aus. Bei Überlänge oder defektem Speicher kann dabei ungesicherter Text verloren gehen. Im Paket entfällt dieser Menüblock. Empfehlung: Den Entwicklungsbefehl als eigene Nacharbeit für alle Eingaben über PageReload führen. Soll ich ihn getrennt vormerken?
