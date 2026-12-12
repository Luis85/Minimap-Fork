---
stage: build
---

# 01: Prozessmodell und Änderungen

**What to build:** Eine Definition mit stabilen IDs bildet Start, Ende, die vier Aufgabentypen, Gateways, Teilprozesse, Bahnen und gerichtete Kanten ab.

**Type:** task

**Status:** ready-for-agent

[Entscheidungen](../spec.md) · Q01–04, Q19–20, Q41–42, Q46 · [Lieferplan](../specs/umsetzung.md) · [Freigegebener Entwurf](../prototype/workflows/clickdummy.html)

## Abnahmekriterien

- [ ] Eine Definition mit stabilen IDs bildet Start, Ende, die vier Aufgabentypen, Gateways, Teilprozesse, Bahnen und gerichtete Kanten ab.
- [ ] Anlegen, Verschieben, Verbinden und Löschen ergeben neue Zustände. Löschen entfernt nur betroffene Kanten, Rückgängig stellt IDs und Positionen wieder her.
- [ ] Ungültige Referenzen und doppelte IDs ergeben feste Fehlergründe. Bestehende Canvas- und Boarddaten bleiben unverändert.
- [ ] Automatisierte Tests belegen den Erfolgsfall und mindestens einen Fehler- oder Grenzfall der beschriebenen Funktion.

## Comments

12.12.2026 · e6be70725 · gebaut in Welle 1, Prüfung am Ende.
