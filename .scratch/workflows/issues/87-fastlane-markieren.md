# 87: Pull Request oder Feature als Fastlane markieren

**What to build:** Ein Label am Pull Request oder ein Feld am Feature gibt ihm Vorrang.

**Type:** task

**Blocked by:** 74

**Status:** ready-for-agent

Plan: [Autopiloten](../specs/autopiloten.md)

## Abnahmekriterien

- [ ] Das Label `fastlane` ist in `.minimap/pr-labels.json` definiert und in der App an einem Pull Request setzbar und entfernbar.
  - Prüfung: standard · Unit-Test · manual
- [ ] Ein Feature lässt sich in der App als Fastlane markieren; die Marke steht in seiner `spec.md`.
  - Prüfung: standard · Unit-Test · manual
- [ ] Ein Agent kann beides ebenso setzen.
  - Prüfung: standard · Unit-Test · manual

## Comments

24.12.2026 · Aus dem Wunsch nach Fastlane, Stapel und mehreren Rechnern.
