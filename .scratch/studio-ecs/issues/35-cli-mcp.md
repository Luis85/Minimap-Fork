# 35: CLI und MCP aus dem Katalog ableiten

**What to build:** Die Agenten-API aus PR #280 erzeugt alle ECS-Befehle und MCP-Werkzeuge aus dem Katalog. Diagnose und Modellabfragen funktionieren ohne sichtbares Fenster.

**Type:** task

**Plan:** [Studio für interaktive Produktmodelle](../spec.md) · [Prüfwege](../../projektkarte/prototype/projektkarte/README.md)

**Blocked by:** 33

**Status:** needs-triage

## Abnahmekriterien

- [ ] ecs.inspect, minimap ecs inspect und ecs_inspect liefern für denselben Aufrufer dieselbe fachliche Antwort. Alle registrierten Operationen werden auch auf Parität geprüft.
  - Prüfung: critical · Alle vier Zugänge liefern denselben fachlichen Wert · manual
- [ ] Ein widerrufenes Token beendet Abos. Rechte für Navigation erlauben keine Änderung. Bei ausstehender Freigabe wartet der Prozess nicht auf ein Fenster.
  - Prüfung: critical · Widerruf beendet das laufende Abonnement · manual
- [ ] Der folgende Prüfweg ist mit Stand, Ergebnis und verbleibenden Grenzen dokumentiert.
  - Prüfung: review · Zwei Clients mit unterschiedlichen Rechten, Widerruf zwischen Abfrage und Aktion sowie Fehlerausgabe im JSON-Modus · manual

## Comments
