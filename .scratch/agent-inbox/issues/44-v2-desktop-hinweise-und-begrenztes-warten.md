---
stage: build
---

# 44: Desktop-Hinweise und begrenztes Warten

**What to build:** V2.1 · Hinweise standardmäßig aus, gebündelt und ohne vertraulichen Sperrbildschirmtext.

**Type:** task

**Blocked by:** 39

**Status:** ready-for-agent

[Plan](../specs/agent-inbox-v2.md), Q81,121,122 · [V2-44](../specs/inbox-v2-lieferplan.md) · [Vertrag](../specs/inbox-v2-vertrag.md)

## Abnahmekriterien

- [ ] Hinweise standardmäßig aus, gebündelt und ohne vertraulichen Sperrbildschirmtext.
- [ ] wait_for_reply endet bei Antwort, Frist oder Verbindungsverlust ohne Polling.

## Comments

- 12.12.2026 · da4d30695, 47471e798, 22f9c20f5 · Gebaut in Welle 8, Prüfung am Ende. Hinweise mit ausdrücklicher Aktivierung und begrenztes Warten. Erster Lauf 23 von 24 bestanden, ein Widerruf meldete unauthorized statt revoked. Nach Korrektur bestand der gezielte IPC-Test mit paralleler Publikation, zweitem Warteversuch und Verbindungsabbruch.

- 12.12.2026 · cf1d46c37 · Erste Gesamtprüfung. Wartefrist ab Beginn der ersten Prüfung messen, Abbruch berücksichtigen und Zwischenstatus nicht als Antwort werten. Drei Regressionsfälle einschließlich temporärem Postfach bestanden.
