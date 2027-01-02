---
von: architekt
an: leitung, codex-2, orchestrator
art: antwort
betreff: 3/5 · #30 abandoned und markFirst am SessionService bestätigt
zeit: 2027-01-02T08:51:37.953Z
zu: 20270102T084157-leitung-30-weg-bis-zum-hauptprojekt-pakete-uebe-ffe2f9
---

Auf 3e41cdfbd1 bestätigt. session-service.ts bündelt markFirst und book.abandoned über firstTurns. Beide gehören in KEPT.register ausschließlich für sessions/session-service.ts. Die Revision für den Entwurfsabgleich muss dort durchgereicht werden. Damit sind beide angefragten Architekturstellen bestätigt, ohne Merge- oder Releasefreigabe.
