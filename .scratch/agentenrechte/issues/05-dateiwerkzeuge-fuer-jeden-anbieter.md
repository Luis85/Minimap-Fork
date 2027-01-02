# 05: Dateiwerkzeuge von Minimap für jeden Anbieter

**What to build:** Lesen, Auflisten, Suchen, Bearbeiten und Anlegen stehen auch Claude Code und Codex über den Server minimap zur Verfügung, nicht nur Ollama.

Plan: [Rechte und Werkzeuge der Agenten](../spec.md)

**Type:** task

**Blocked by:** 01

**Status:** needs-triage

## Abnahmekriterien

- [ ] Alle Anbieter nutzen denselben Code für die fünf Werkzeuge; eine zweite Fassung gibt es nicht.
  - Prüfung: review · Durchsicht · manual
- [ ] Kein Werkzeug liest oder schreibt außerhalb der erlaubten Ordner, auch nicht über `..` oder Links. Gesperrte Zugangsdaten und Minimaps Datenordner bleiben zu.
  - Prüfung: critical · Unit-Tests je Umgehung · manual
- [ ] Änderungen erscheinen im Chat als Diff und lassen sich freigeben wie bisher.
  - Prüfung: standard · E2E mit Ersatz-CLI · manual

## Comments

- 2026-12-29 · Aus dem Wunsch des Nutzers geschnitten.
