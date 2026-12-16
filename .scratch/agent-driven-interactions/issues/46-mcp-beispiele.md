# 46: Komponenten über MCP auffindbar machen

**What to build:** Ergänze den Agentenkatalog um kurze Verwendungsregeln, einzelne Schemas und getestete Beispielaufrufe.

**Type:** task

**Blocked by:** 13, 43, 44, 45

**Status:** needs-triage

Plan: [E7–E8](../specs/entscheidungen.md) · [MCP-Kurzformat](../specs/mcp/README.md) · [Clickdummy](../prototype/auswahlseiten/README.md#alltagskomponenten-ausprobieren) · [Abnahme](../specs/umsetzung.md#gemeinsame-abnahme)

## Abnahmekriterien

- [ ] get_capabilities nennt nur tatsächlich unterstützte Typen. get_docs liefert pro Typ einen Aufruf, Eingabeschema, Rückgabe und fachliche Fehler.
- [ ] Automatisierte Vertragstests prüfen die elf Beispiele und fachliche Negativfälle. Bei fehlender Funktion bleibt die Rückfrage im Chat möglich.
- [ ] Der Katalog im Clickdummy und die Produktbeispiele stimmen in Feldnamen und IDs überein. Das Plus-Menü lässt den bisherigen Entwurf unverändert.

## Comments
