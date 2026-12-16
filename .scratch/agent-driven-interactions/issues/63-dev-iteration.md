# 63: Feedback, Prüfnachweis und neue Fassung verbinden

**What to build:** Verbinde die bestätigten Studio-Hinweise und die erneute Prüfung mit einer expliziten Übernahme der neuen Fassung.

**Type:** task

**Blocked by:** 62, 17

**Status:** needs-triage

Plan: [E13](../specs/entscheidungen.md) · [Dev-Browser](../specs/dev-browser.md) · [Auftrag 63](../specs/uebergabe.md#auftrag-63) · [Abnahme](../specs/umsetzung.md#gemeinsame-abnahme)

Die Referenzprüfung läuft mit `node .scratch/agent-driven-interactions/specs/mcp/dev-browser-check.mjs --view=stil`. Für die Produktumsetzung die vorhandenen Studio-Ports und lokale Testprojekte verwenden. Keine Abhängigkeit des Produktcodes von .scratch und keine Aktionen in Nutzersessions.

## Abnahmekriterien

- [ ] Nur gesendete Hinweise sind per Cursor abrufbar. Fassung, Ansicht, Anker und Breite bleiben zugeordnet. Ein wiederholter Abruf führt zu keiner doppelten Verarbeitung.
- [ ] Ein E2E-Test trennt Nutzereingaben und Testzustand. dev_refresh zeigt die neue Fassung im Prüftab und bewahrt die Nutzeransicht bis zur bestätigten Übernahme.
- [ ] Bei ungültiger Fassung bleibt die letzte gültige Ansicht nutzbar. Das Ergebnis nennt die tatsächlich geprüfte Version, die Prüfung und offene Grenzen.

## Comments
