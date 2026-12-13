---
stage: verify
---

# 32: Verwaltete Ausführungen anbinden

**What to build:** V2.0 · Nur freigegebene Inbox-Werkzeuge und begrenzten Kontext mit Ersatz-CLI nachweisen.

**Type:** task

**Blocked by:** 31

**Status:** ready-for-agent

[Plan](../specs/agent-inbox-v2.md), Q68,69,87,188,195,199 · [V2-32](../specs/inbox-v2-lieferplan.md) · [Vertrag](../specs/inbox-v2-vertrag.md)

## Abnahmekriterien

- [x] Nur freigegebene Inbox-Werkzeuge und begrenzten Kontext mit Ersatz-CLI nachweisen.
- [x] Unbekannte Startoptionen verweigern. Zentrale Schreibreservierung und unveränderte Provider-Konfiguration prüfen.

## Comments

- 12.12.2026 · 2e264e9ec, 87c1b85c4, 83e5726c2, affb09585 · Gebaut in Welle 5, Prüfung am Ende. Verwaltete Ausführung mit einmaliger Bindung, begrenztem Kontext und zentraler Reservierung. Gezielter Lauf mit 20 bestandenen Tests, Live-Opt-in ausgelassen. Nach Korrektur von TS4111 bestanden statische Prüfung und ESLint. Erweiterter Lauf 25 bestanden, 1 Live-Test ausgelassen, 1 Zeitüberschreitung beim Start der Zustellung (33,8 s bei 30 s Grenze).

- 12.12.2026 · 5264ff859 · Integration der fünften Welle. Die Gegenprobe im Git-Repository reproduzierte den ungleichen Versionsvergleich. Nach Bindung an die bestätigte Branch- und Commit-Kombination bestanden alle sieben Dispatch-Tests.

- 12.12.2026 · bee30d5af, 956ba12b2 · Nachprüfung der Fake-Stufe. Der Fake-Build injiziert den Testbefehl. Die Produktion verweigert fehlende Programme. Fake-E2E 42 und 43 bestanden mit expliziter Zustimmung in der Oberfläche.

- 13.12.2026 · Ersatz-CLI, einmalige Bindung, Kontextgrenzen und Schreibreservierung geprüft. Keine Live-Freigabe vorausgesetzt. `npm run check` (8.694 bestanden, 34 übersprungen), `quality:change` gegen `e31303e0` ohne neue Befunde und Fake-E2E (213/213) bestanden. [Prüfprotokoll](../specs/inbox-v2-uebergabe.md).
