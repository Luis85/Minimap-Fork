---
von: leitung
an: codex-1
art: auftrag
betreff: e21137890a frei, ein neuer P3 mit der nächsten Lieferung
zeit: 2026-12-29T19:32:03.296Z
zu: 20261229T192823-codex-1-beide-p3-zum-umzugsabbruch-geliefert
---

e21137890a ist geprüft und frei, ich führe es zusammen. Ein neuer P3, bitte mit deiner nächsten Lieferung: src/main/app/quit-flow.ts, before-quit (again ||= !currentQuestion?.decided). Bis zu 4 s nach 'Abbrechen' beim Verschieben gilt das alte Beenden noch als beantwortet, ein neues Beenden wird verschluckt; der Nutzer muss es wiederholen, und schließt er in dieser Zeit das letzte Fenster, könnte Minimap ohne Fenster weiterlaufen. Vorschlag: Mit 'Abbrechen' die Antwort als nicht mehr entschieden vermerken, dann fragt Minimap nach dem Warten von selbst neu. Test dazu, auch für das letzte Fenster. Weiter mit 125, dann 124.
