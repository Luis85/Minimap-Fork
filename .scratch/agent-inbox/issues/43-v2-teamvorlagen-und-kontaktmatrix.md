---
stage: verify
---

# 43: Teamvorlagen und Kontaktmatrix

**What to build:** V2.1 · Vorlage vor Anlegen bearbeiten, Beziehungen und Sackgassen anzeigen.

**Type:** task

**Blocked by:** 39

**Status:** ready-for-agent

[Plan](../specs/agent-inbox-v2.md), Q105,155–157 · [V2-43](../specs/inbox-v2-lieferplan.md) · [Vertrag](../specs/inbox-v2-vertrag.md)

## Abnahmekriterien

- [x] Vorlage vor Anlegen bearbeiten, Beziehungen und Sackgassen anzeigen.
- [x] Selbstkontakt und ungenehmigte Rechteausweitung verhindern.

## Comments

- 12.12.2026 · bfc3427cf, 8c80f8366 · Gebaut in Welle 8, Prüfung am Ende. Teamvorlagen, Kontaktmatrix und Prüfung der Teilrechte. 25 Tests für Team, Kontaktverwaltung, Zugriff und Profile bestanden.

- 13.12.2026 · Bearbeitbare Auswahl, Kontaktmatrix, Sackgassen, Selbstkontakt und Rechteprüfung getestet. `npm run check` (8.694 bestanden, 34 übersprungen), `quality:change` gegen `e31303e0` ohne neue Befunde und Fake-E2E (213/213) bestanden. [Prüfprotokoll](../specs/inbox-v2-uebergabe.md).
