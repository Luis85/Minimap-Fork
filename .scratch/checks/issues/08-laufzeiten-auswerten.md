---
stage: verify
---

# 08: Laufzeiten auswerten

**What to build:** Der Nutzer sieht zu jedem Check, wie lange er dauert, wie sich das entwickelt und wie oft er durchfällt.

Plan: [Lokale Checks](../spec.md)

**Type:** task

**Blocked by:** 03, 07

**Status:** ready-for-agent

## Hinweise

- Aufbau nach dem abgenommenen Clickdummy aus 03.

## Abnahmekriterien

- [x] Je Check stehen letzte, typische (Median) und längste Laufzeit, Zahl der Läufe und Anteil der durchgefallenen, mit wählbarem Zeitraum.
  - Prüfung: standard · Unit- und Komponententest · manual
  - Beleg: test · tests/unit/renderer/src/components/checks/CheckDurations.test.ts, tests/unit/shared/checks/measurements.test.ts
- [x] Ein Verlauf zeigt, ab welchem Commit ein Check langsamer wurde.
  - Prüfung: standard · Komponententest · manual
  - Beleg: test · CheckDurations.test.ts „zeigt im Verlauf, ab welchem Commit er langsamer ist“
- [x] Eine Gruppe zeigt den Anteil jedes Checks an ihrer Laufzeit.
  - Prüfung: standard · Komponententest · manual
  - Beleg: test · CheckDurations.test.ts „nennt bei einer Gruppe den Anteil jedes Checks“
- [x] Ein Agent liest dieselben Werte über `checks.metrics`; Ansicht und Operation rechnen nicht getrennt.
  - Prüfung: standard · Unit-Test · manual
  - Beleg: test · Vertrag `src/shared/plugins/checks/contract.ts` zeigt auf die Operation, gerechnet wird nur in `metricsOf`; tests/unit/main/app/serve-core.checks.test.ts
- [x] Abgebrochene Läufe und Läufe mit Zeitüberschreitung verfälschen die typische Laufzeit nicht und stehen getrennt.
  - Prüfung: standard · Unit-Test · manual
  - Beleg: test · measurements.test.ts „typisch und längste zählen nur bestandene Läufe“, CheckDurations.test.ts

## Comments

- 2026-12-29 · Aus dem Wunsch des Nutzers geschnitten.
- 2026-12-29 · Gebaut: Seite „Laufzeiten der Checks“, erreichbar über das Menü „Gehe zu“, die Suche der App und am aufgeklappten Check eines Pull Requests. Von Hand im Fenster noch nicht geprüft.
