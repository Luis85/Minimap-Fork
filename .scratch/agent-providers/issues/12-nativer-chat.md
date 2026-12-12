---
stage: build
---

# 12: Nativen Chat über das Register öffnen

**What to build:** Den vorhandenen Codex-Adapter, Ereignisse, Anfragen, Arbeitsordner und Recovery an den gemeinsamen Einstieg anschließen.

**Type:** task

**Blocked by:** 10, native-agent-sessions/07, native-agent-sessions/09

**Status:** ready-for-agent

[Grundlage](../specs/architektur.md) · [Lieferplan](../specs/lieferplan.md) · Grundlage

## Abnahmekriterien

- [ ] Chat und Claude können nebeneinander laufen. Ablehnung, verlorene Verbindung und erneutes Öffnen behalten den bestätigten Stand.
- [ ] Keine zweite Chat-Implementierung, kein stiller CLI-Login und keine Ausweichabrechnung. Abgelöste Zugriffswege sind entfernt.

## Comments

12. Dezember 2026 · Welle 5, dfeba5a9b und dd7be00e7. 61 gezielte Tests vor dem Abgleich mit den Einstellungen. Gemeinsame Prüfung folgt.
