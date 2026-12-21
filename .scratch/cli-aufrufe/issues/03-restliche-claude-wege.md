# 03: Die übrigen Wege von Claude über den Startdienst

**What to build:** `claude.turn`, `background`, `background-answer`, `terminal`, `sessions`, `probe`, `quota` und `commit-suggestion` stehen im Katalog und starten über den Startdienst, mit den heutigen Argumenten und der heutigen Umgebung.

**Type:** task

**Blocked by:** 02

**Status:** ready-for-agent

## Abnahmekriterien

- [ ] Jeder Weg aus der Tabelle „Migration der Wege“ der Spec für Claude läuft über den Startdienst; `claude-provider/turns.ts`, `background-turns.ts`, `claude-cli/index.ts`, `shared/claude/claude-cli.ts`, `claude-native/protocol.ts`, `access.ts`, `quota/claude.ts` und `git/commit-suggest.ts` bauen keine Argumente mehr selbst.
  - Prüfung: review · Keine eigene Argumentliste mehr in diesen Dateien · manual
- [ ] Aufrufe genau wie heute, auch die Umgebung (Allowlist, `claudeEnvironment()`, Endpunkt, Worktree-Variablen, `MINIMAP_INBOX_TURN`): Aufzeichnung unter `fixtures/cli-aufrufe/`, die Tests aus dem Inventar (`claude-provider/*`, `claude-cli/*`, `shared/claude/claude-cli.test.ts`, `quota/account.test.ts`, `platform/*`) bleiben ohne Änderung der Erwartung grün.
  - Prüfung: standard · Vergleichstest je Weg · manual
- [ ] Terminal-Wege liefern einen Befehl für die PTY (`mode: terminal`), die PTY bleibt beim Terminal-Vertrag; `--bg` und die Proben laufen als `run`.
  - Prüfung: standard · Test je Art mit dem Ersatz aus `tests/fakes/` · manual
- [ ] Bis 08 nimmt die Zusammensetzung `claudeSafeMode` für die Wege, die heute `--safe-mode` setzen (Proben, Kontingent).
  - Prüfung: standard · Test mit `claudeSafeMode` an und aus · manual
- [ ] `ClaudeProcess` (`printClaude`, `runClaude`, `claudeTerminal`) hat keinen Nutzer mehr außerhalb des Adapters von `AgentCli`.
  - Prüfung: review · Suche im Code · manual
- [ ] Die gespeicherten `respawnFlags` der Antwort an Hintergrund-Sessions werden gegen den Katalog geprüft wie heute gegen die isolierte Menge.
  - Prüfung: standard · Test: fremde Flags führen zu keiner Antwort · manual

## Comments
