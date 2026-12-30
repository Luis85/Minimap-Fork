# 23: Eigene Checks eines Pull Requests am Handy freigeben, starten und beurteilen

**What to build:** Was der Mensch am Handy an einem Pull Request anlegt, gibt er dort auch frei, startet es und entscheidet Sichtprüfungen.

Plan: [Lokale Checks](../spec.md), E11

**Type:** task

**Blocked by:** 21

**Status:** needs-triage

## Hinweise

- Heute zeigt „Einstellungen“, „Checks“ nur die Checks des Projekts im Hauptordner. Ein eigener Check bleibt am Handy bei „Wartet auf Freigabe“ stehen, bis ihn jemand am Rechner freigibt oder ein Agent darum bittet.
- Für das Projekt gibt es Freigabe, Start und Urteil schon (14, 16); neu ist nur der Ordner des Pull Requests.
- Zu entscheiden: ob eigene Checks auch von selbst starten, etwa bei jedem Commit.

## Abnahmekriterien

- [ ] Freigeben, starten und beurteilen geht am Pull Request ohne Rechner.
  - Prüfung: critical · E2E in der gebauten App · manual

## Comments

- 2026-12-30 · Beim Bau von 21 aufgefallen.
