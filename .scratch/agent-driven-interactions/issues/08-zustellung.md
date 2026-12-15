# 08: Warteweisen und Zustellung wiederaufnehmen

**What to build:** Warteweisen und Zustellung wiederaufnehmen und das Ergebnis für Phase 2 (Session-Integration) nachweisen.

**Type:** task

**Blocked by:** 05

**Status:** needs-triage

Grundlage: [Q10, Q27–28, Q36–37](../specs/entscheidungen.md) · [Plan und Qualitätskriterien](../specs/umsetzung.md) · [Bedienung](../specs/bedienung.md)

## Abnahmekriterien

- [ ] Alle drei Modi durchlaufen Neustart, Verbindungsabbruch und optionales Ablaufdatum. Fehlender Push zeigt ausstehende Zustellung.
- [ ] Korrekturen verweisen auf das Original. Ein neuer Lauf startet ausschließlich mit gültiger Erlaubnis.
- [ ] Nach Sessionende bleibt die Seite erhalten. Eine explizite Neuzuordnung überträgt keinen alten Auftrag stillschweigend.

## Comments
