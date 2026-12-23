---
stage: build
---
# 73: Agentenschritt endet durch geprüfte Fakten

**What to build:** Ein Schritt endet ohne Bestätigung, wenn Minimap seine Bedingung selbst festgestellt hat: CI grün, Entwurfsstatus, Label, Review oder neuer Pull Request.

**Type:** task

**Blocked by:** 71, 72

**Status:** ready-for-agent

Plan: [Autopiloten](../specs/autopiloten.md)

## Abnahmekriterien

- [ ] Die Bedingung wird am Pull Request und am aktuellen Commit geprüft, nie aus dem Text des Agenten gelesen.
  - Prüfung: review · Unit-Test · manual
- [ ] Endet die Session ohne erfüllte Bedingung oder läuft die Frist ab, wartet der Lauf mit „braucht dich“.
  - Prüfung: standard · Unit-Test · manual
- [ ] Nach einem Neustart der App wird weiter geprüft, ohne den Auftrag erneut zu senden.
  - Prüfung: review · Unit-Test · manual

## Comments

23.12.2026 · Aus dem Wunsch nach mehreren Autopiloten je Projekt.

23.12.2026 · Gebaut (932e6d34c bis zu diesem Commit), Prüfung am Ende. Ein Promptschritt endet mit Bestätigung oder mit geprüften Bedingungen (CI grün, Entwurfsstatus, Label, Review, neuer Pull Request) und Frist; die Regel für Sessionende, Frist und Neustart steht in `docs/workflows.md` und in `src/main/workflows/triggers/facts-wait.ts`. Belegt durch Unit-Tests mit einem Ersatz für GitHub. Offen: die Prüfung an einem echten Pull Request in der laufenden App (`manual` bei jedem Kriterium).
