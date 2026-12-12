---
stage: build
---

# 18: Dienstaufgaben und Kompensation

**What to build:** Typisierte lokale Aktionen für Shell, Skript, Datei, Ticket, Nachricht und Teilworkflow beachten Rechte, Arbeitsordner, Zeitlimit und Ausgabeprüfung.

**Type:** task

**Blocked by:** 12, 14

**Status:** ready-for-agent

[Entscheidungen](../spec.md) · Q11, Q34–36, Q44–45, Q54–55 · [Lieferplan](../specs/umsetzung.md) · [Freigegebener Entwurf](../prototype/workflows/clickdummy.html)

## Abnahmekriterien

- [ ] Typisierte lokale Aktionen für Shell, Skript, Datei, Ticket, Nachricht und Teilworkflow beachten Rechte, Arbeitsordner, Zeitlimit und Ausgabeprüfung.
- [ ] Fehlerpfade unterscheiden sichere Wiederholung und unklare Wirkung. Kompensation ist konfiguriert, protokolliert und bei möglichen Verlusten separat bestätigt.
- [ ] Einzeltests zeigen Eingaben und Ergebnisse. Vorschau allein führt keine externe Aktion aus.
- [ ] Automatisierte Tests belegen den Erfolgsfall und mindestens einen Fehler- oder Grenzfall der beschriebenen Funktion.

## Comments

12.12.2026 · 08be75db3 · gebaut in Welle 6, Prüfung am Ende.
