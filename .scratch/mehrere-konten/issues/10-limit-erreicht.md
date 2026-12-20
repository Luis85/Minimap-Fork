# 10: Limit erreicht: Session und Autopilot warten

**What to build:** Erreicht ein Konto sein Limit, bleibt die Session an ihm gebunden und zeigt „braucht dich“ mit dem Zeitpunkt, und der Autopilot startet erst nach dem Zurücksetzen im selben Konto weiter.

**Type:** task

**Blocked by:** 04, 09

**Status:** ready-for-agent

**Plan:** [Entwurf](../specs/konten.md) Q4, Q5, Q14 · [ADR 0037](../../../docs/adr/0037-konten-als-eigene-konfigurationsordner.md)

## Abnahmekriterien

- [ ] Ein `rate_limit_event` mit `rejected` oder ein Kontingentfehler setzt die Session auf „braucht dich“ mit dem Grund „Limit bis {Zeit}“ (Q4).
  - Prüfung: standard · Test mit synthetischem Ereignis · manual
- [ ] Minimap schickt den Turn nicht erneut und bietet keine Fortsetzung in einem anderen Konto an.
  - Prüfung: critical · Review, Test ohne erneutes Senden · manual
- [ ] Der Autopilot startet keine neuen Tickets, solange das Konto am Limit ist, und zeigt „wartet · Limit bis {Zeit}“. Nach dem gespeicherten `resetsAt` startet er im selben Konto weiter, ohne im Hintergrund nachzufragen (Q14).
  - Prüfung: review · Test mit falscher Uhr · manual
- [ ] Ohne bekannten Zeitpunkt wartet der Autopilot, bis der Nutzer ihn fortsetzt.
  - Prüfung: standard · Test ohne `resetsAt` · manual

## Comments

2026-12-20: Übergabe an den Autopilot.
