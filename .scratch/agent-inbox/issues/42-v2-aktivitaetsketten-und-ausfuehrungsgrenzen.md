---
stage: verify
---

# 42: Aktivitätsketten und Ausführungsgrenzen

**What to build:** V2.1 · Kette über Threadgrenzen prüfen, pausieren, beenden und einzeln erweitern.

**Type:** task

**Blocked by:** 41

**Status:** ready-for-agent

[Plan](../specs/agent-inbox-v2.md), Q104,108–111,198 · [V2-42](../specs/inbox-v2-lieferplan.md) · [Vertrag](../specs/inbox-v2-vertrag.md)

## Abnahmekriterien

- [x] Kette über Threadgrenzen prüfen, pausieren, beenden und einzeln erweitern.
- [x] Wiederholung erkennen, vor Grenze warnen und unsicheren Stopp kenntlich machen.

## Comments

- 12.12.2026 · c23d7f463, 1870f13a4, 832b7a2bb, 254d2cf74 · Gebaut in Welle 10, Prüfung am Ende. Kettenübergreifende Begrenzungen, Einzelsteuerung und Notstopp. Erste 31 Zustellprüfungen, vier Integrationsfälle und eine DOM-Prüfung bestanden. Nachprüfung zu unsicherem Stopp und Wartegrenzen läuft.

- 12.12.2026 · 254d2cf74 (Wiederholung) · Serielle Nachprüfung der Kettensteuerung. Im kombinierten Lauf bestanden 46 von 51 Tests, 5 Fälle in claims.test.ts brachen nach Zeitüberschreitungen ab. Im unveränderten Einzelaufruf auf der Integration bestanden anschließend 12 von 12 Fällen in 45,46 s. Kein Test- oder Prozesslimit geändert.

- 12.12.2026 · 1c82f2faf · Erste vollständige Fake-Stufe. Eine bestätigte Beendigung wurde beim Lesen fälschlich als gescheitert dargestellt. Die Nachprüfung derselben automatischen Übernahme erhält den Abbruchstatus.

- 12.12.2026 · a2f8b0b58 · Gesamtprüfung und Korrekturlauf. Unbelegte optionale Grenzen wurden fälschlich als Nullwerte gespeichert. Nach der Korrektur bleiben sie ungesetzt. 6/6 gezielte Tests bestanden.

- 13.12.2026 · Kettengrenzen, Pausen, Einzeländerung, unsicherer Stopp und globale Sperre geprüft. Externe Clients bleiben außerhalb der Prozesskontrolle. Nach dem anfänglichen roten Test für nicht gesetzte Grenzen blieb die ursprüngliche Nutzlastprüfung erhalten. `npm run check` (8.694 bestanden, 34 übersprungen), `quality:change` gegen `e31303e0` ohne neue Befunde und Fake-E2E (213/213) bestanden. [Prüfprotokoll](../specs/inbox-v2-uebergabe.md).
