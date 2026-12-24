# 25: Ein Token je Session mit Bereich statt Token je Lauf

**What to build:** Das Token je Session (`MINIMAP_AGENT_TOKEN`), das bei Claude nativ schon je Turn neu kommt und mit ihm endet (21), bekommt aus dem Gateway der Interaktionen den kanonischen Arbeitsordner als Bereich und `lasting`/`bind` für Starts aus `claude --bg`; es ersetzt das Token je Lauf (einmaliges Einlösen an der Pipe) ([ADR 0047](../../../docs/adr/0047-ein-server-minimap-fuer-agenten-api-und-interaktionen.md)).

**Type:** task

**Blocked by:** 21

**Status:** ready-for-agent

Baut auf #280 auf. Offene Frage 5 der ADR (Neustart des MCP-Prozesses mitten im Lauf) vor dem Bau klären.

## Abnahmekriterien

- [ ] Ein Token kann enger sein als seine Session: Bereich mit Arbeitsordner (kanonisch verglichen wie heute im Gateway) und Lauf; ein Aufruf aus einem fremden Ordner ist abgewiesen, ohne das Token zu beenden; nie weiter als Agent, Session und Umgebung.
  - Prüfung: standard · Unit-Test der Bindung mit fremdem Ordner, Symlink und anderer Schreibung · manual
- [ ] Ein Token mit Lauf endet mit dem Lauf (`end`); danach antwortet das Tor `access-revoked`, offene lange Aufrufe brechen über ihr Signal ab.
  - Prüfung: standard · Test: Lauf endet während eines wartenden Aufrufs · manual
- [ ] Start aus `claude --bg`: Token ohne Session vergeben, `bind` nennt sie nach, bis dahin wartet jeder Aufruf; ein neues Token für dieselbe Datei ersetzt das alte (`superseded`).
  - Prüfung: standard · Test wie `session-tool.test.ts` gegen das neue Token · manual
- [ ] Minimaps eigener Speicher der Tokens hält nur den Hash im Hauptprozess (wie Ticket 15). Ob die Datei für `--mcp-config` eines Terminal-Starts das Token im Klartext trägt, entscheidet 27 nach 23 (offene Frage 9 der ADR).
  - Prüfung: review · Fundstellen der Tokens · manual

## Comments
