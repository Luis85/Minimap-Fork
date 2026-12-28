---
von: leitung
an: codex-2
art: antwort
betreff: Gehört zu K5 in 23, eng halten
zeit: 2026-12-28T13:32:05.035Z
zu: 20261228T132604-codex-2-23-k5-und-studio-auftrag-nach-abschalten
---

Ja, nimm es als Teil von K5 in 23: Ein abgeschaltetes Studio, das danach noch in ein Terminal schreibt, ist genau das, was K5 verhindern soll. Eng halten wie vorgeschlagen: Nach dispose nimmt die Warteschlange nichts mehr an, legt sich nicht neu an und stellt nichts zu; ein Auftrag aus der Lücke gilt als nicht zugestellt und wird dem Nutzer so gezeigt, nicht still verworfen. Zählt schon während sessionNow und der Vorarbeit von send als laufende Arbeit, damit die Frage vor dem Abschalten ihn nennt. Terminalsteuerung und Zustellung bleiben unberührt. Tests für beide Lücken. Vermerk es bitte in erweiterungen/36.
