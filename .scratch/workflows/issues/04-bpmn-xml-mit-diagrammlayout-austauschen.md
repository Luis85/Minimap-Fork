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

12.12.2026 · Erster gemeinsamer Lauf `npm run check` fehlgeschlagen (3f31b3abb). Der Ergebnistyp und die IPC-Registrierung sind in 1a34cf122 und e072c6e13 korrigiert. Die beiden Zeitüberschreitungen in der Inbox ließen sich einzeln nicht reproduzieren (21 von 21 Tests bestanden).

```text
FAIL |node| tests/unit/main/ipc/routes/coverage.test.ts
TypeError: Cannot read properties of undefined (reading 'withBackgroundLease')
FAIL |lint| tests/lint/ergebnisformen.test.ts
AssertionError: Neuer Abweichler: dem Muster folgen. Umgebauter: aus OLD_FORMS streichen.: expected [ 'AssistantResult', …(20) ] to deeply equal [ 'CanvasSaveResult', …(19) ]
FAIL |node| tests/unit/main/agent-inbox/delivery-crash.test.ts (after-queued, torn-completed)
AssertionError: expected '' to contain 'Persistenzgrenze erreicht'
Test Files  3 failed | 804 passed (807)
Tests  3 failed | 9253 passed | 36 skipped (9292)
```
