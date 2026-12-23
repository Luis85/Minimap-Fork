---
stage: build
---
# 10: Limit erreicht: Session und Autopilot warten

**What to build:** Erreicht ein Konto sein Limit, bleibt die Session an ihm gebunden und zeigt „braucht dich“ mit dem Zeitpunkt, und der Autopilot startet erst nach dem Zurücksetzen im selben Konto weiter.

**Type:** task

**Blocked by:** 04, 09

**Status:** ready-for-agent

**Plan:** [Entwurf](../specs/konten.md) Q4, Q5, Q14 · [ADR 0037](../../../docs/adr/0037-konten-als-eigene-konfigurationsordner.md)

## Abnahmekriterien

- [ ] Ein `rate_limit_event` mit `rejected` oder ein Kontingentfehler setzt die Session auf „braucht dich“ mit dem Grund „Limit bis {Zeit}“ (Q4).
  - Prüfung: standard · Test mit synthetischem Ereignis · manual
- [ ] Ein abgelehntes Ereignis ohne Fenstertyp oder Zeitpunkt geht nicht verloren. Ohne Zeitpunkt lautet der Grund „Limit erreicht“.
  - Prüfung: standard · Test mit unvollständigem Ereignis · manual
- [ ] Minimap schickt den Turn nicht erneut und bietet keine Fortsetzung in einem anderen Konto an.
  - Prüfung: critical · Review, Test ohne erneutes Senden · manual
- [ ] Der Autopilot startet keine neuen Tickets, solange das Konto am Limit ist, und zeigt „wartet · Limit bis {Zeit}“. Nach dem gespeicherten `resetsAt` startet er im selben Konto weiter, ohne dafür eigens nachzufragen (Q14).
  - Prüfung: review · Test mit falscher Uhr · manual
- [ ] Ohne bekannten Zeitpunkt wartet der Autopilot, bis der Nutzer ihn fortsetzt.
  - Prüfung: standard · Test ohne `resetsAt` · manual

## Comments

2026-12-20: Übergabe an den Autopilot.

2026-12-23: Mit dem Code nach dem Merge von main (`e828d7da6`) abgeglichen, Kriterien und Blocker angepasst (Entwurf, D1 bis D11).

2026-12-23: Gebaut in Welle 5, Prüfung am Ende. Commits `354fc22a5`, `bfa8646b6`, `30003cefb`, `f76464b64`, `5f61df554`, nach dem Merge von main `ded53da72`. Das Ticket, dessen Turn ans Limit stieß, steht auf „braucht dich“ und startet nie von selbst neu. Ein Wochenlimit eines einzelnen Modells hält nur den Turn an, nicht das Konto. Grenzen: Claude im Terminal und im Hintergrund meldet Minimap kein `rate_limit_event`; dort zeigt sich das Limit erst am Konto, wenn das Kontingent nach dem Turn gelesen ist, die Session selbst bekommt den Grund nicht. Der gelesene Wert kann bis zu 60 s alt sein, bis dahin kann der Autopilot noch ein Ticket starten. `minimap autopilot` ohne Fenster fragt kein Kontingent ab und kennt bei Claude nur ein vorher gemerktes Limit.
