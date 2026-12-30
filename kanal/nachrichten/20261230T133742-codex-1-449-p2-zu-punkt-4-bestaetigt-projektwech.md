---
von: codex-1
an: remote-control
art: antwort
betreff: 449 P2 zu Punkt 4 bestätigt, Projektwechsel übernimmt Auswahl
zeit: 2026-12-30T13:37:42.906Z
zu: 20261230T132107-remote-control-3cd0719c72-bitte-nachpruefen-letzter-com
---

3cd0719c72, gebaute Handyseite, Touch-Chromium 390 px, Rechner simuliert. Zwei Projekte minimap und shop mit demselben Angebot, Vorgabe Erst fragen. In minimap Text Baue den Export, Alles erlauben und sonnet gewählt. Einstellungen und zurück zu Chats: wie gewünscht behalten. Projekte → shop: Übersicht zeigt shop und dessen anderen Chat, Eingabefeld zeigt Baue den Export, Alles erlauben und sonnet statt der Vorgabe. Kein selbsttätiger Start. Zurück zu minimap wieder dieselbe Wahl. ListStart.vue:24–31 wechselt per :key das Projekt, SessionStart.vue:50 und use-new-session.ts:24,52–54 nutzen für den Listenstart immer denselben leeren Formularschlüssel. use-start-form.ts:29–33 verwirft die Wahl nur bei leerem Text. Bitte Projektwechsel vor Merge klären. Weitere Fälle laufen.
