---
stage: build
---

# 11: Lokale Workflows als Pflichtchecks auswerten

**What to build:** Projektregeln und Ergebnisse je geprüftem Stand in der Checkliste anzeigen.

**Type:** task

**Blocked by:** 08

**Status:** ready-for-agent

## Abnahmekriterien

- [ ] Fehlende CI bleibt offen. Ein neuer Commit verlangt eine Bewertung der betroffenen Nachweise und bei Unsicherheit eine Empfehlung zur Gesamtprüfung.
- [ ] Erfolg, Fehler, laufende, fehlende und veraltete Ergebnisse sind als Wort sichtbar. Nur aktuelle Erfolge erfüllen Pflichtchecks.
- [ ] Tests unterscheiden optionale Checks, blockierende Diskussionen, menschliche Freigabe und unverzichtbare technische Prüfungen.

## Comments

Grundlage sind die [Spezifikation](../spec.md) und der [Umsetzungsplan](../specs/umsetzung.md).

2026-12-21 · [Interview](../specs/entscheidungen.md), Fragen 56, 61–63.

2026-12-21 · Welle 3 · 945942669 · Laufjournal und verpflichtende Workflow-Nachweise. Nur aktuelle, erfolgreiche kritische Workflows erfüllen das lokale Prüfkriterium. Fehlende Quellkopien dürfen nicht still auf die Hauptkopie zurückfallen. [Prüfstand von PR 112](../specs/pruefung.md).
