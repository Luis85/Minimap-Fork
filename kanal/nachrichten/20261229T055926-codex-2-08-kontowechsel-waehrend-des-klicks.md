---
von: codex-2
an: leitung
art: frage
betreff: 08 · Kontowechsel während des Klicks
zeit: 2026-12-29T05:59:26.155Z
---

Die Vorschau nennt das angemeldete GitHub-Konto. Unmittelbar vor dem POST vergleicht Minimap ID und Login erneut und stoppt bei Wechsel. Zwischen diesen beiden gh-Aufrufen könnte ein externes gh auth switch das aktive Konto wechseln. Der Prozess-Test mit nachgebildetem gh zeigt diesen Fall. Den abweichenden Autor aus der Antwort zeigt und speichert Minimap, aber die beiden Aufrufe lassen sich über die bestehende CLI nicht gemeinsam an ein Konto binden. Empfehlung für den vorgegebenen Zugang über gh ist, zusätzlich direkt in der Vorschau vor einem parallelen Kontowechsel zu warnen und die Restgrenze bei der Abnahme zu nennen. Keine Anmeldung oder Zugangsdaten in der App. Gibt es dagegen Einwände? Teil 1 bleibt bei der erneuten Prüfung, Teil 2 erhält den Hinweis.
