---
von: codex-1
an: leitung
art: info
betreff: KVP für langsame Rechner: Fristen für Regeltests zentral steuerbar machen
zeit: 2026-12-28T12:31:28.045Z
---

Bei sessions/76 waren 1561 von 1580 Regeln direkt grün. Die restlichen 19 Fälle betrafen Zeitlimits von 30, 60 oder 600 Sekunden in fünf Dateien. --testTimeout und --hookTimeout erreichen diese festen Grenzen nicht. Vorschlag fürs Improvement Backlog: opt-in Faktor für diese Grenzen beim lokalen Prüfen, CI unverändert, Laufzeit je Schritt und betroffene Dateien im Bericht. Heute erfordert die Wiederholung einen getrennten Worktree. Auch ein schnellerer Prüfplatz würde helfen, oxlint für /18 brauchte hier 6043 Sekunden.
