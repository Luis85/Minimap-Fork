# 06: Minimaps MCP-Server und Inbox-Programm über den Startdienst

**What to build:** Der Weg `minimap.mcp-server` (`<app> --minimap-mcp-server=<art> --user-data-dir=…`) steht im Katalog und wird aus ihm zusammengesetzt; dazu `minimap.inbox` (`inbox --environment <pfad>`), sobald geklärt ist, wo Minimap diesen Aufruf baut.

**Type:** task

**Blocked by:** 02

**Status:** ready-for-agent

## Abnahmekriterien

- [ ] `shared/mcp/server-switch.ts` nimmt den Aufruf aus dem Katalog; Argumente und Namen `MINIMAP_AGENT_TOKEN`/`_DOOR` sind `protocol`, `--ozone-platform=headless` nach System wie heute.
  - Prüfung: standard · Test gegen den heutigen Eintrag, `mcp-endpoint/agent-environment.test.ts` und `app/session-servers.test.ts` ohne Änderung der Erwartung grün · manual
- [ ] Die Einträge, die Minimap in `--mcp-config` und in Projektdateien schreibt (ADR 0028), bleiben Byte für Byte gleich.
  - Prüfung: standard · Format-Test der Einträge · manual
- [ ] Geklärt und in der Spec ergänzt, wo der Aufruf des Inbox-Programms entsteht: `src/main/adapters/inbox-stdio/launch.ts` liest nur seine Argumente (`inbox|provision --environment <pfad>`), das Inventar nennt keinen Start durch Minimap; startet Minimap es nicht selbst, ist nur der Eintrag für Clients ein Weg im Katalog.
  - Prüfung: review · Fundstelle im Code oder Begründung in der Spec · manual
- [ ] Die Vorschau dieser Wege zeigt Tokens nur gekürzt; `MINIMAP_AGENT_TOKEN`/`_DOOR` sind feste `env`-Einträge, eine Zusatzvariable mit diesem Namen ergibt `flag-locked`.
  - Prüfung: standard · Test der Vorschau · manual

## Comments

- 2026-12-21 (Umsetzung, Writer): `minimap.mcp-server` und `minimap.inbox` stehen im Katalog (`src/shared/cli-calls/minimap.ts`, alle Einträge `protocol`, Werte je Aufruf `perCall`, kein `--help`); `mcpServerArguments` setzt aus dem Katalog zusammen, der Eintrag für Clients in `ipc/routes/inbox-access.ts` ebenso. Aufzeichnung vorher (`fixtures/cli-aufrufe/minimap-*`, `tests/unit/main/cli-calls/minimap-recording.test.ts`): Argumente je Art, Paket/Entwicklung und System, die Einträge für `--mcp-config` und Codex `-c`, der Eintrag des Inbox-Programms; alle Byte für Byte gleich. Fundstelle Inbox: Minimap startet das Programm nie selbst, baut den Aufruf aber an zwei Stellen für einen Client: `ipc/routes/inbox-access.ts` (Eintrag für Clients) und `claude-provider/turns.ts` `mcpArgs` (`--mcp-config` der Inbox-Turns, mit `MINIMAP_INBOX_TURN`); `provision` ruft Minimap nirgends auf. Die Stelle in `turns.ts` bleibt für `claude.turn` (03): dort `composeCall('minimap.inbox', {}, { values: inboxServerValues(cwd) })`. In der Spec ergänzt (Wege, Migration, Vorschläge). Die Projektdateien nach ADR 0028 nennen nur die URL des Endpunkts, keinen Aufruf: nichts zu ändern. Offen: `preview()` gibt es erst mit 08; geprüft sind `secret` an den Tokens und `flag-locked` für Zusatzvariablen und Zusatzargumente mit festen Namen.
- 2026-12-21 (Umsetzung, Writer): Nach dem Merge von `feature/cli-aufrufe` (8edb87575, mit 03) nimmt auch der Inbox-Server des Agenten-Turns den Weg `minimap.inbox`: `claude-provider/turns.ts` setzt ihn zusammen (`inboxServer`), `claudeTurnCall` (`shared/cli-calls/claude-runs.ts`) bekommt Programm und Argumente statt nur des Programms; ein Ordner, der sich nicht zusammensetzen lässt, ergibt `invalid-input` wie bisher. Die Aufzeichnungen `claude-turn/inbox*.json` und `minimap-*` sind unverändert grün; Spec-Zeile der Migration angepasst.
