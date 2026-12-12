---
stage: build
---

# 04: BPMN-XML mit Diagrammlayout austauschen

**What to build:** Die unterstützten Knoten, Typen, Bedingungen und Verbindungen überstehen einen XML-Rundlauf mit BPMN-DI für Positionen, Größen und Wegpunkte.

**Type:** task

**Blocked by:** 01

**Status:** ready-for-agent

[Entscheidungen](../spec.md) · Q02–05, Q64 · [Lieferplan](../specs/umsetzung.md) · [Freigegebener Entwurf](../prototype/workflows/clickdummy.html)

## Abnahmekriterien

- [ ] Die unterstützten Knoten, Typen, Bedingungen und Verbindungen überstehen einen XML-Rundlauf mit BPMN-DI für Positionen, Größen und Wegpunkte.
- [ ] Minimap-spezifische Aufgabeneinstellungen haben einen eigenen Namensraum. Ein fremdes Testmodell lässt sich lesen und nach Verschieben wieder öffnen.
- [ ] Unbekannte Inhalte bleiben erhalten oder sperren verlustbehaftetes Speichern. Beschädigtes XML und externe Entitäten lösen weder Zugriffe noch Starts aus.
- [ ] Automatisierte Tests belegen den Erfolgsfall und mindestens einen Fehler- oder Grenzfall der beschriebenen Funktion.

## Comments

12.12.2026 · cf8b048c4 · gebaut in Welle 2, Prüfung am Ende.
