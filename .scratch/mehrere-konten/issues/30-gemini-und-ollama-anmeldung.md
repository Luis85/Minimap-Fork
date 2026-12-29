# 30: Anmeldung von Gemini und Ollama-Cloud klären

**What to build:** Klären, wie sich Gemini und Ollama-Cloud über ihre eigenen Befehle in dieselbe Karte einfügen und was ihre Bedingungen erlauben.

**Type:** research

**Status:** needs-triage

**Plan:** [Entwurf](../specs/konten.md) D31, D36 · [ADR 0037](../../../docs/adr/0037-konten-als-eigene-konfigurationsordner.md)

## Abnahmekriterien

- [ ] Für `agy login` und `ollama signin` ist festgehalten: Browser oder Code, Ausgabe, Ende des Befehls und Abfrage des Zustands.
  - Prüfung: review · Versuch je Programm · manual
- [ ] Die Bedingungen beider Anbieter zur Anmeldung über fremde Programme sind mit Primärquelle festgehalten.
  - Prüfung: critical · Bestätigung durch den Nutzer · manual
- [ ] Entschieden ist je Anbieter: Karte, Hinweis wie bisher oder nichts.
  - Prüfung: review · Entscheidung im Entwurf · manual

## Comments

2026-12-26: Gemini zeigt heute nur den Hinweis „agy login“, für Ollama-Cloud gibt es keine Anmeldung in Minimap.
