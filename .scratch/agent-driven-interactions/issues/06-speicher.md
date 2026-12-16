# 06: Stand und Zustellauftrag lokal sichern

**What to build:** Stand und Zustellauftrag lokal sichern und das Ergebnis für Phase 1 (Fundament) nachweisen.

**Type:** task

**Blocked by:** 01

**Status:** needs-triage

Grundlage: [Q5, Q28, Q33, Q35](../specs/entscheidungen.md) · [Plan und Qualitätskriterien](../specs/umsetzung.md) · [Vertrag](../specs/vertrag.md)

[Fachregeln zur Leselast](../specs/fuehrung.md)

## Abnahmekriterien

- [ ] Antwort und Zustellauftrag werden atomar gespeichert. Tests simulieren Beenden vor und nach Empfang.
- [ ] Wiederholung nutzt dieselbe Ereignis-ID. Erst Bestätigung wechselt von gespeichert zu zugestellt.
- [ ] Unlesbare Daten werden validiert und isoliert. Der letzte gültige Stand ist ohne Agentenstart lesbar.
- [ ] Wiederaufnahme erhält aktive und inaktive Zweige, Versuch und Berichtsauswahl getrennt. Ein Neustart überträgt keine privaten Zwischenstände.

## Comments
