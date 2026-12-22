# 03: Die übrigen Wege von Claude über den Startdienst

**What to build:** `claude.turn` (ein Weg „Agenten-Turn“ für Autopilot, Inbox und Antwort nur lesend, Q6), `background`, `background-answer`, `terminal`, `sessions`, `probe`, `quota` und `commit-suggestion` stehen im Katalog und starten über den Startdienst, mit den heutigen Argumenten und der heutigen Umgebung.

**Type:** task

**Blocked by:** 02

**Status:** ready-for-agent

## Abnahmekriterien

- [ ] Jeder Weg aus der Tabelle „Migration der Wege“ der Spec für Claude läuft über den Startdienst; `claude-provider/turns.ts`, `background-turns.ts`, `claude-cli/index.ts`, `shared/claude/claude-cli.ts`, `claude-native/protocol.ts`, `access.ts`, `quota/claude.ts` und `git/commit-suggest.ts` bauen keine Argumente mehr selbst.
  - Prüfung: review · Keine eigene Argumentliste mehr in diesen Dateien · manual
- [ ] Aufrufe genau wie heute, auch die Umgebung (Allowlist, `claudeEnvironment()`, Endpunkt, Worktree-Variablen, `MINIMAP_INBOX_TURN`, alle als feste `env`-Einträge): Aufzeichnung unter `fixtures/cli-aufrufe/`, Prompt als `<prompt>`, die Tests aus dem Inventar (`claude-provider/*`, `claude-cli/*`, `shared/claude/claude-cli.test.ts`, `quota/account.test.ts`, `platform/*`) bleiben ohne Änderung der Erwartung grün.
  - Prüfung: standard · Vergleichstest je Weg · manual
- [ ] Autopilot, Inbox und Antwort nur lesend nehmen denselben Weg `claude.turn`; sie unterscheiden sich nur in Werten je Aufruf (Profil, MCP-Konfiguration, `MINIMAP_INBOX_TURN`), nicht in Einträgen des Katalogs.
  - Prüfung: standard · Unit-Test des Katalogs: ein Weg, drei Aufzeichnungen aus derselben Zusammensetzung · manual
- [ ] Terminal-Wege liefern einen Befehl für die PTY (`mode: terminal`), die PTY bleibt beim Terminal-Vertrag; `--bg` und die Proben laufen als `run`.
  - Prüfung: standard · Test je Art mit dem Ersatz aus `tests/fakes/` · manual
- [ ] Bis 08 nimmt die Zusammensetzung `claudeSafeMode` für die Wege, die heute `--safe-mode` setzen (Proben, Kontingent).
  - Prüfung: standard · Test mit `claudeSafeMode` an und aus · manual
- [ ] `ClaudeProcess` (`printClaude`, `runClaude`, `claudeTerminal`) hat keinen Nutzer mehr außerhalb des Adapters von `AgentCli`.
  - Prüfung: review · Suche im Code · manual
- [ ] Die gespeicherten `respawnFlags` der Antwort an Hintergrund-Sessions werden gegen den Katalog geprüft wie heute gegen die isolierte Menge; sobald es Abweichungen gibt (08), gegen den wirksamen Aufruf (Q14).
  - Prüfung: standard · Test: fremde Flags führen zu keiner Antwort · manual

## Comments
- 2026-12-21 (Umsetzung, Writer): Wege `claude.turn`, `background`, `background-answer`, `terminal`, `sessions`, `probe`, `quota`, `commit-suggestion` im Katalog (`shared/cli-calls/claude-runs.ts`), 33 Aufzeichnungen unter `fixtures/cli-aufrufe/` vor der Migration, danach über den Startdienst byte-gleich; Port `AgentCli` mit `run` und `terminal`. Abweichungen: Proben und Kontingent setzen heute kein `--safe-mode` (Test: gleich mit `claudeSafeMode` an und aus); Menü („Über Minimap“), Start im Terminal und Commit-Vorschlag starten über den Startdienst (`AppParts.claudeCalls`); außerhalb der Plattform ruft nichts mehr `printClaude`, `runClaude` oder `claudeTerminal`.
- 2026-12-22 (Interview, Orchestrator): Entscheidung Q28 in der Spec (Modus auf `--bg` vom Profil festgelegt, Nachtrag in 29) und Q29 (Nachtrag in 08): `--safe-mode` auch auf Probe und Kontingent.
- 2026-12-22 (Fixer, Review PR #315): Gründe des Startdiensts statt Exit-Code 1: `adapters/claude-cli/index.ts` (`--bg`, Autopilot, Befehle der Sessions, `attach`) und `terminal/start-terminal.ts` nennen Art und Wort (`src/shared/cli-calls/refusal.ts`); `AgentCli` ohne `run`/`terminal`, wenn die Plattform sie nicht kann (`adapters/platform/agent-cli.ts`).
