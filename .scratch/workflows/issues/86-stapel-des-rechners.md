# 86: Gemeinsamer Stapel des Rechners

**What to build:** Was der Rechner beansprucht hat, steht in einem Stapel, den seine Autopiloten der Reihe nach abarbeiten.

**Type:** task

**Blocked by:** 85

**Status:** ready-for-agent

Plan: [Autopiloten](../specs/autopiloten.md)

## Abnahmekriterien

- [ ] Beim Einschalten nimmt ein Autopilot auf Wunsch auch Pull Requests auf, die schon passen.
  - Prüfung: review · Unit-Test · manual
- [ ] Der Abstand der Abfragen ist einstellbar, Vorgabe 5 Minuten.
  - Prüfung: standard · Unit-Test · manual
- [ ] Die Reihenfolge ist Fastlane, Priorität, Alter, über alle Autopiloten des Rechners.
  - Prüfung: standard · Unit-Test · manual
- [ ] Der Rechner beansprucht nur so viele Pull Requests, wie die Einstellung erlaubt; der Rest bleibt für andere frei.
  - Prüfung: review · Unit-Test · manual
- [ ] Die Tagesgrenze ist je Autopilot einstellbar. Die Grenze je Pull Request bleibt.
  - Prüfung: standard · Unit-Test · manual

## Comments

24.12.2026 · Aus dem Wunsch nach Fastlane, Stapel und mehreren Rechnern.
