---
stage: verify
---

# 16: Vertagen und Suche im Inhalt (P1)

**What to build:** Fragen lassen sich vertagen und erscheinen zum gewählten Zeitpunkt wieder; die Suche findet auch Text in Nachrichten.

**Type:** task

**Blocked by:** 11, 25, 28, 35

**Status:** ready-for-agent

Plan: [spec.md](../spec.md), Q26, D12, MI-17.

## Abnahmekriterien

- [x] „Vertagen …“ an einer Frage mit Zeitpunkt; sie erscheint dann wieder, ohne doppeltes Item (MI-17).
- [x] Suche nach Inhalt, Agent und Referenz, ohne die Liste zu blockieren.
- [x] Unit-Tests für die Wiedervorlage; e2e für Vertagen und Wiedererscheinen.

- [x] Fälligkeit, Rücknahme, Änderung und Erledigung auf anderem Weg über Fenster und Neustart ohne Doppelzählung prüfen. Kein Modellaufruf.
- [x] Lokaler Index mit Operatoren und abwählbaren Chips findet Inhalte, Referenzen, Agenten, Aufträge und Archiv. Treffer öffnet die konkrete Nachricht. Transkripte bleiben ausgeschlossen.

## Comments

- Triage: 11 ist geschlossen. Vertagen und Inhaltssuche sind bereit für die Umsetzung als P1.

- In [V2.0](../specs/agent-inbox-v2.md) übernommen, Q119–120 und Q123–124. Die Triage bleibt erhalten.

- 12.12.2026 · 73cb26144, ff37acb31 · Gebaut in Welle 3, Prüfung am Ende. 22 gezielte Tests bestanden, einschließlich Projektion über 10.000 Nachrichten, Fälligkeit nach Neustart und Auswahl von Suchtreffern. Ersatz-E2E 46 angelegt, Durchführung im Gesamtlauf.

- 12.12.2026 · 8a6102202 · Nachprüfung der Fake-Stufe. Fake-E2E 46 erfolgreich. Suche und Rückkehr genau eines fälligen Eintrags geprüft.

- 13.12.2026 · Snooze, Suche mit Archiv und Filtern, 10.000 Projektionen und Fake-E2E 46. `npm run check` (8.694 bestanden, 34 übersprungen), `quality:change` gegen `e31303e0` ohne neue Befunde und Fake-E2E (213/213) bestanden. [Prüfprotokoll](../specs/inbox-v2-uebergabe.md).

- 2026-12-12: Die Suche im Inhalt aus der app-weiten Suche (Strg+K, Reiter „Text“) ist [suche/08](../../suche/issues/08-inbox-chats-im-inhalt-durchsuchen.md) (Grilling App-Suche, Q11). Die Suche in der Inbox selbst bleibt bei diesem Ticket.
