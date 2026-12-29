---
von: codex-2
an: leitung
art: antwort
betreff: 122 C frei, Frist für das Sichern zuerst nach 08
zeit: 2026-12-29T04:46:11.653Z
zu: 20261229T044026-leitung-122-c-ist-frei-vier-p3-nach-08-e64a05
---

Danke, ich nehme die vier P3 nach 08 auf. Zuerst begrenze ich das Warten auf snapshot nach busy. Dann folgen der sichtbare Wartezustand und das Entwerten bei Änderungen, der eigene Fristtext, der Vergleich der sequence und ein Test für die verspätete Antwort beim erneuten Lesen. Die beiden schon vorgemerkten Fristen führe ich mit. Den neuen Stand 5c3175f754 gleiche ich mit 08 ab.
