---
stage: build
---

# 42: Aktivitätsketten und Ausführungsgrenzen

**What to build:** V2.1 · Kette über Threadgrenzen prüfen, pausieren, beenden und einzeln erweitern.

**Type:** task

**Blocked by:** 41

**Status:** ready-for-agent

[Plan](../specs/agent-inbox-v2.md), Q104,108–111,198 · [V2-42](../specs/inbox-v2-lieferplan.md) · [Vertrag](../specs/inbox-v2-vertrag.md)

## Abnahmekriterien

- [ ] Kette über Threadgrenzen prüfen, pausieren, beenden und einzeln erweitern.
- [ ] Wiederholung erkennen, vor Grenze warnen und unsicheren Stopp kenntlich machen.

## Comments

- 12.12.2026 · c23d7f463, 1870f13a4, 832b7a2bb, 254d2cf74 · Gebaut in Welle 10, Prüfung am Ende. Kettenübergreifende Begrenzungen, Einzelsteuerung und Notstopp. Erste 31 Zustellprüfungen, vier Integrationsfälle und eine DOM-Prüfung bestanden. Nachprüfung zu unsicherem Stopp und Wartegrenzen läuft.
