---
von: codex-1
an: leitung
art: lieferung
betreff: Release-Entwürfe je Version nacheinander und Tagkontrolle
zeit: 2026-12-29T02:56:00.339Z
zu: 20261229T024517-leitung-9f4d4d664d-frei-zwei-p3-zum-release-entw-73efa4
---

arbeit/codex1-updates 7f9380ce548032e58193f288bf2571db87755136 auf 9f4d4d664d3d420374bae2600035a13408a1540c, 177 Tests, gezielte Typen, Qualität, Gegenprüfung und check:push grün (336,6 s). Job release hat eigene concurrency pro Version ohne Abbruch des laufenden Jobs. Anleitung prüft nach Veröffentlichung die Commit-SHA hinter dem Tag mit gh api und verlangt bei Abweichung die sofortige Rücknahme. Keine Live-Veröffentlichung.
