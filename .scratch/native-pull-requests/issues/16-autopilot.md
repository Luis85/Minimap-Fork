---
stage: build
---

# 16: PR-Schritte im Autopiloten konfigurieren

**What to build:** Draft, Beschreibung, Prüfanfrage und Agenten-Review pro Projekt einzeln schaltbar machen.

**Type:** task

**Blocked by:** 05, 15

**Status:** ready-for-agent

## Abnahmekriterien

- [ ] Die bestätigte Teilmenge eines PRs begrenzt den Auftrag unabhängig vom geöffneten Ordner. Ein fremdes Ticket desselben Bereichs bleibt unverändert.
- [ ] Manuell, Assistiert, Automatisch und Bis zum Review beachten Projektgrenzen und Ressourcenbudgets. Nur betroffene Aufgaben warten auf Entscheidungen. Wiederanlauf erzeugt keine doppelten Aufträge.
- [ ] Ein Lauf behält die ursprüngliche Zuordnung zu Arbeitsstand, PR und Worktree. Pausierte Arbeitsstände erhalten keine automatischen Änderungen.
- [ ] Mit deaktivierten Optionen bleibt der bisherige Ticketablauf erhalten. Wiederanlauf erzeugt weder einen zweiten Draft noch ein doppeltes Review.
- [ ] Manuelle Beschreibungsteile bleiben erhalten. Fehler sind sichtbar. Der Autopilot erteilt keine Freigabe und führt keinen Merge aus.

## Comments

Grundlage sind die [Spezifikation](../spec.md) und der [Umsetzungsplan](../specs/umsetzung.md).

2026-12-21 · [Interview](../specs/entscheidungen.md), Fragen 58–60, 99–105.

2026-12-21 · Welle 3 · a7efde352 · Autopilot-Optionen je Projekt, Arbeitsstand und PR mit expliziter Ticketauswahl. Startfenster und Parallelität begrenzen neue Aufträge. Die vier Vorbereitungsschritte erzeugen editierbare Aufträge. Die Übergabe veröffentlicht und mergt nichts. Token- und Kostenlimits sind nicht umgesetzt. [Prüfstand von PR 112](../specs/pruefung.md).
