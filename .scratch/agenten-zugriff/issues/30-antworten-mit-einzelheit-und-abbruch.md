# 30: Antworten der Agenten-API mit Einzelheit, Abbruch und eigener Wartezeit

**What to build:** Eine Ablehnung der Agenten-API nennt neben dem Grund, was zu korrigieren ist; ein Aufruf lässt sich abbrechen, und eine Operation nennt ihre längste Wartezeit. Voraussetzung für 26 ([ADR 0047](../../../docs/adr/0047-ein-server-minimap-fuer-agenten-api-und-interaktionen.md)).

**Type:** task

**Status:** ready-for-agent

Aus der Architekturprüfung vom 2026-12-23: `minimap-interactions` antwortet heute mit `path`, `rule`, `check` und Verweis auf die Doku (`src/shared/interactions/reasons.ts:86-92`), die Hülle der Agenten-API nur mit `reason` (`src/shared/agent-api/mcp-face.ts:40-50,96-98`). Ohne diese Angaben könnte ein Agent eine abgelehnte Seite nicht gezielt korrigieren.

## Abnahmekriterien

- [ ] Eine Ablehnung trägt wahlweise `detail` mit geschlossener Form (`path`, `rule`, `check`, `docs`); Tor, Hülle, Tür, MCP und CLI reichen es durch, eine ältere Gegenseite ohne `detail` bleibt lesbar.
  - Prüfung: standard · Unit-Test je Weg, Verträglichkeit in beide Richtungen · manual
- [ ] Der Handler bekommt ein `AbortSignal`; schließt der Client die Verbindung zur Tür, bricht der Aufruf ab.
  - Prüfung: standard · Test über `memoryAgentDoor` · manual
- [ ] Eine Operation nennt ihre längste Wartezeit; der Client der Tür wartet länger als sie. Heute sind beide 30 s (`src/main/adapters/agent-api-door/client.ts:19`, `src/shared/interactions/interaction.ts:39`), eine volle Wartezeit kann als `no-answer` enden.
  - Prüfung: standard · Test mit voller Wartezeit · manual
- [ ] Eine Operation kann ein eigenes veröffentlichtes Eingabeschema nennen (für `content`, heute `src/main/adapters/interactions-mcp/tools.ts:80-104`); geprüft wird immer mit dem Valibot-Schema.
  - Prüfung: standard · Unit-Test von `tools/list` · manual

## Comments
