# 24: Interaktionen sicher exportieren

**What to build:** Interaktionen sicher exportieren und das Ergebnis für Phase 7 (Erweiterungen) nachweisen.

**Type:** task

**Blocked by:** 23

**Status:** needs-triage

Grundlage: [Q35, Q40](../specs/entscheidungen.md) · [Plan und Qualitätskriterien](../specs/umsetzung.md) · [Architektur](../specs/architektur.md)

[Fachregeln zur Leselast](../specs/fuehrung.md)

## Abnahmekriterien

- [ ] HTML, PDF, PNG und JSON geben den gewählten Stand wieder. Projekte erhalten Dateien nur nach explizitem Export.
- [ ] Tests belegen, dass keine aktiven SDK-Zugänge oder Rechte exportiert werden. Aktive Inhalte sind gekennzeichnet.
- [ ] Abbruch lässt bestehende Dateien unverändert. Offline-Grenzen werden vorab benannt.
- [ ] PDF, HTML und JSON verwenden denselben Berichtsstand. Private Quizantworten und Lösungsschlüssel werden ohne ausdrückliche Auswahl nicht exportiert.

## Comments
