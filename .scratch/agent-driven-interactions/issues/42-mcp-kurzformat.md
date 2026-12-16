# 42: MCP-Kurzformat und Rückweg umsetzen

**What to build:** Ergänze create_interaction um kurze, typisierte Aufrufe mit optionalem Warten und stabiler Wiederholung.

**Type:** task

**Blocked by:** 01, 02

**Status:** needs-triage

Plan: [E7–E8](../specs/entscheidungen.md) · [MCP-Kurzformat](../specs/mcp/README.md) · [Clickdummy](../prototype/auswahlseiten/README.md#alltagskomponenten-ausprobieren) · [Abnahme](../specs/umsetzung.md#gemeinsame-abnahme)

## Abnahmekriterien

- [ ] Der Kurzaufruf choice funktioniert ohne vorherigen Katalogabruf, ohne HTML und ohne selbst definiertes Antwortschema. Der ausführliche Vertrag bleibt nutzbar.
- [ ] Ein Timeout liefert pending und Cursor. Wiederholung desselben requestKey erzeugt keine zweite Seite. Ein Konflikt und eine fremde Session werden abgewiesen.
- [ ] Tests prüfen Fachfehler mit Pfad und Regel, unbekannte Typen, Ergebnis mit stabiler ID und Ablehnung ohne Wahl.

## Comments
