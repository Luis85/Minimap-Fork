# 88: Fastlane hält andere Arbeit an

**What to build:** Nimmt der Rechner einen Pull Request der Fastlane auf, ruht die Arbeit seiner übrigen Autopiloten, bis er abgenommen ist.

**Type:** task

**Blocked by:** 84, 86, 87

**Status:** ready-for-agent

Plan: [Autopiloten](../specs/autopiloten.md)

## Abnahmekriterien

- [ ] Mit dem Start des Laufs der Fastlane halten alle anderen Läufe der Autopiloten auf diesem Rechner an, in jeder offenen Umgebung. Sessions des Nutzers laufen weiter.
  - Prüfung: review · Unit-Test · manual
- [ ] Während des Halts startet nur Arbeit am Pull Request der Fastlane, auch seine Review.
  - Prüfung: review · Unit-Test · manual
- [ ] Mit dem Label `done`, dem Merge, dem Schließen oder dem Entfernen der Marke geht die angehaltene Arbeit weiter.
  - Prüfung: review · Unit-Test · manual
- [ ] Wartet der Pull Request der Fastlane auf einen Menschen, geht sie ebenfalls weiter und hält beim nächsten Lauf erneut an.
  - Prüfung: review · Unit-Test · manual
- [ ] Eine zweite Fastlane wartet auf die erste.
  - Prüfung: standard · Unit-Test · manual
- [ ] Die Kette läuft einmal echt: anhalten, umsetzen, prüfen, fortsetzen.
  - Prüfung: review · live · manual

## Comments

24.12.2026 · Aus dem Wunsch nach Fastlane, Stapel und mehreren Rechnern.
