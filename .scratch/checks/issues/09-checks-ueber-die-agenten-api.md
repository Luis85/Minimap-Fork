# 09: Checks über die Agenten-API

**What to build:** Ein Agent listet die Checks, startet freigegebene vor dem Push und liest Ergebnis und Laufzeit.

Plan: [Lokale Checks](../spec.md)

**Type:** task

**Blocked by:** 04

**Status:** needs-triage

## Abnahmekriterien

- [ ] Auflisten, Starten und Lesen gibt es als Operationen der Agenten-API.
  - Prüfung: standard · Unit-Test · manual
- [ ] Ein Agent kann nichts freigeben. Bei einem nicht freigegebenen Check bekommt er diesen Grund genannt.
  - Prüfung: critical · Unit-Test · manual
- [ ] Ein Check im Worktree des Agenten nennt, ob ungesicherte Änderungen dabei waren; so ein Ergebnis erfüllt keine Pflicht beim Pull Request.
  - Prüfung: critical · Unit-Test · manual

## Comments

- 2026-12-29 · Aus dem Wunsch des Nutzers geschnitten.
