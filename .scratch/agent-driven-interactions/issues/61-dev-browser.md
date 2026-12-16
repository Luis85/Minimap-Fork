# 61: Dev-Browser aus der Session öffnen

**What to build:** Öffne über open_dev_browser die registrierte Studio-Quelle der Session und erhalte die Gesprächsposition.

**Type:** task

**Blocked by:** 20, 34

**Status:** needs-triage

Plan: [E13](../specs/entscheidungen.md) · [Dev-Browser](../specs/dev-browser.md) · [Auftrag 61](../specs/uebergabe.md#auftrag-61) · [Abnahme](../specs/umsetzung.md#gemeinsame-abnahme)

Die Referenzprüfung läuft mit `node .scratch/agent-driven-interactions/specs/mcp/dev-browser-check.mjs --view=stil`. Für die Produktumsetzung die vorhandenen Studio-Ports und lokale Testprojekte verwenden. Keine Abhängigkeit des Produktcodes von .scratch und keine Aktionen in Nutzersessions.

## Abnahmekriterien

- [ ] Ein zweiter Aufruf nutzt dieselbe Instanz. Fremde Session, freie URL und ungeprüfter Pfad werden abgelehnt. Die Quelle stammt aus dem vorhandenen Studio-Register.
- [ ] Der Einstieg ist aus nativem Composer, Terminal und Interaktionsrahmen erreichbar. Kein Agentenaufruf öffnet einen zweiten Schreiber.
- [ ] Ein Test weist nach, dass beim Öffnen noch keine Prüffreigabe besteht. Nicht verfügbare Provider zeigen einen Grund.

## Comments
