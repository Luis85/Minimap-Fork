---
stage: build
---

# 10: Session-Manager und exklusiven Zugriff verbinden

**What to build:** Gemeinsame Reservierungen vor nextAccess und native Laufverwaltung setzen und über Session-ID öffnen.

**Type:** task

**Blocked by:** 07, 09, native-agent-sessions/12

**Status:** ready-for-agent

[Grundlage](../specs/architektur.md) · [Lieferplan](../specs/lieferplan.md) · Grundlage

## Abnahmekriterien

- [ ] Doppelte Anfragen, zwei Fenster, Alias über zwei Profile, verschwundene Ansicht und spätes Exit-Ereignis haben deterministische Fälle.
- [ ] Ohne bestätigte externe Freigabe bleibt ein zweiter Schreiber gesperrt. Wiederanbindung erzeugt keinen weiteren Auftrag.

## Comments

12. Dezember 2026 · Welle 4, dbd60dab6 und Zusammenführung f83e7d443. 89 gezielte Tests mit den Richtlinien aus Ticket 13 bestanden. Gemeinsame Prüfung folgt.
