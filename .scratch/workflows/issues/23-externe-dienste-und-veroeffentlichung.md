---
stage: build
---

# 23: Externe Dienste und Veröffentlichung

**What to build:** HTTP-Aktionen und Pull Requests verwenden ausgewählte Ziele und lokal zugelassene Verbindungen. Ausgehende Daten sind vorab prüfbar.

**Type:** task

**Blocked by:** 18, 19

**Status:** ready-for-agent

[Entscheidungen](../spec.md) · Q34, Q49, Q54, Q66–68 · [Lieferplan](../specs/umsetzung.md) · [Freigegebener Entwurf](../prototype/workflows/clickdummy.html)

## Abnahmekriterien

- [ ] HTTP-Aktionen und Pull Requests verwenden ausgewählte Ziele und lokal zugelassene Verbindungen. Ausgehende Daten sind vorab prüfbar.
- [ ] Externe Veröffentlichung und Kompensation erfordern die passende ausdrückliche Freigabe. Unklarer Ausgang wird abgeglichen.
- [ ] Tests mit Fakes prüfen verweigerte Rechte, Zeitüberschreitung und Schutz von Geheimnissen ohne Netzwerkzugriff.
- [ ] Automatisierte Tests belegen den Erfolgsfall und mindestens einen Fehler- oder Grenzfall der beschriebenen Funktion.

## Comments

12.12.2026 · a41b77014, 84a7646b1 · gebaut in Welle 8, Prüfung am Ende.
