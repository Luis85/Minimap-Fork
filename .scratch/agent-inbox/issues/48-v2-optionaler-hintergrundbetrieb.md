---
stage: build
---

# 48: Optionaler Hintergrundbetrieb

**What to build:** V2.2 · Ohne Opt-in keine Ausführung nach Schließen des letzten Fensters.

**Type:** task

**Blocked by:** 42

**Status:** ready-for-agent

[Plan](../specs/agent-inbox-v2.md), Q169,198 · [V2-48](../specs/inbox-v2-lieferplan.md) · [Vertrag](../specs/inbox-v2-vertrag.md)

## Abnahmekriterien

- [ ] Ohne Opt-in keine Ausführung nach Schließen des letzten Fensters.
- [ ] Mit Opt-in Systemstatus, Notstopp und Wiederanlauf mit isoliertem Ersatzprovider nachweisen.

## Comments

- 12.12.2026 · 8e205b112, 5609e12e7, 5881ce893 · Gebaut in Welle 11, Prüfung am Ende. Hintergrundbetrieb nur nach Opt-in je bestätigter Inbox. 46 Domänen- und zwei Oberflächentests bestanden. Beim nächsten Programmstart erst wieder nach Öffnen der bestätigten Umgebung aktiv. Keine automatische Einrichtung eines Systemdiensts. Betriebssystem-Menü und Tastaturbedienung insbesondere unter Linux noch manuell zu prüfen.
