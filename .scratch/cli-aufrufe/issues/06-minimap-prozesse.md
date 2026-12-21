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
