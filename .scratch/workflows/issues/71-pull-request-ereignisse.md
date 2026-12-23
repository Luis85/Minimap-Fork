---
stage: build
---
# 71: Pull Requests im Ereigniskatalog

**What to build:** Label gesetzt, angelegt, bereit für Review, Prüfungen beendet, Review abgegeben und gemergt sind Ereignisse des Katalogs. Minimap liest GitHub dafür regelmäßig, solange ein Autopilot sie braucht.

**Type:** task

**Blocked by:** 70

**Status:** ready-for-agent

Plan: [Autopiloten](../specs/autopiloten.md)

## Abnahmekriterien

- [ ] Jedes Ereignis steht mit Schema, Satz und Beispiel im Katalog und in `docs/ereignisse.md`.
  - Prüfung: standard · Katalogtest · manual
- [ ] Das erste Lesen meldet nichts; eine Änderung meldet genau ein Ereignis, auch wenn die App dazwischen zu war.
  - Prüfung: standard · Unit-Test mit gestelltem GitHub · manual
- [ ] Ohne eingeschalteten Autopiloten auf Pull Requests fragt Minimap GitHub nicht von selbst.
  - Prüfung: standard · Unit-Test · manual
- [ ] Ein Pull Request aus einem Fork löst keinen Lauf aus.
  - Prüfung: review · Unit-Test · manual
- [ ] Offline, abgemeldet und Anfragegrenze sind als Wort sichtbar und verlieren kein Ereignis.
  - Prüfung: standard · Unit-Test · manual
- [ ] Ein ADR hält das regelmäßige Lesen fest, `PRODUCT.md` nennt es.
  - Prüfung: standard · Dateien · manual

## Comments

23.12.2026 · Aus dem Wunsch nach mehreren Autopiloten je Projekt.

23.12.2026 · Gebaut in Welle 1 (15b0a5837 bis f6e288d66), Prüfung am Ende. Offline, abgemeldet und Anfragegrenze liegen als Gründe vor (`PR_WATCH_REASONS`); das Wort dazu zeigt erst 76.
