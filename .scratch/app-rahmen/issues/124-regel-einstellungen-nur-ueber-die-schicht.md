# 124: Regel: Einstellungen nur über die Schicht

**What to build:** Eine Lint-Regel oder ein Grenztest stellt sicher, dass kein Modul außer dem Adapter der Schicht eine Einstellungsdatei liest oder schreibt.

**Type:** task

**Blocked by:** 120, erweiterungen/52

**Status:** ready-for-agent

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 7 · Entscheidungen 82, 101

**Anforderungen:** A14

## Abnahmekriterien

- [ ] Greift ein Modul außerhalb des Adapters auf `settings.json` oder eine Datei der Erweiterungs-Einstellungen zu, scheitert die Prüfung.
  - Prüfung: standard · Regeltest unter `tests/lint/` mit gutem und schlechtem Fall · manual
- [ ] `docs/architecture.md` nennt die Regel in der Tabelle der Prüfer.
  - Prüfung: standard · Zeile in der Tabelle · manual

## Comments
