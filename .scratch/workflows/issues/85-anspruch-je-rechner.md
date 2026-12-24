# 85: Ein Rechner beansprucht einen Pull Request

**What to build:** Von mehreren Rechnern mit demselben Repository nimmt genau einer einen Pull Request, auch mit demselben GitHub-Konto.

**Type:** task

**Blocked by:** 74

**Status:** ready-for-agent

Plan: [Autopiloten](../specs/autopiloten.md)

## Abnahmekriterien

- [ ] Ein Lauf an einem Pull Request startet erst, wenn dieser Rechner die Markierung nach ADR 0052 hält.
  - Prüfung: review · Unit-Test · manual
- [ ] Versuchen es zwei Profile gleichzeitig, startet genau eines.
  - Prüfung: review · Unit-Test, dazu live mit zwei Profilen auf einem Rechner · manual
- [ ] Ohne Netz, Anmeldung oder Schreibrecht startet nichts, der Grund steht als Wort da.
  - Prüfung: standard · Unit-Test · manual
- [ ] Der Name des Rechners ist vorgegeben und änderbar; nach einer Änderung bleibt der Anspruch der eigene.
  - Prüfung: standard · Unit-Test · manual
- [ ] Ein Mensch kann einen Anspruch freigeben. Von selbst übernimmt kein Rechner einen fremden.
  - Prüfung: review · Unit-Test · manual
- [ ] Von selbst, ohne Klick, schreibt Minimap auf GitHub nur unter `refs/minimap/claims/`.
  - Prüfung: review · Unit-Test · manual

## Comments

24.12.2026 · Aus dem Wunsch nach Fastlane, Stapel und mehreren Rechnern.
