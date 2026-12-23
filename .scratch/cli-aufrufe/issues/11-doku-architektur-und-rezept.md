# 11: Doku: Architektur und Rezept „neuer Anbieter“

**What to build:** `docs/architecture.md` nennt Katalog, Zusammensetzung, Port `AgentCli` und Startdienst als den einen Weg zu jeder Agenten-CLI; das Rezept `docs/howto/agent-provider.md` sagt, wie ein neuer Anbieter seine Aufrufwege in den Katalog trägt.

**Type:** task

**Blocked by:** 06, 07, 08

**Status:** ready-for-agent

## Abnahmekriterien

- [ ] Architektur: Zeilen unter „Schichten und Ordner“ und „Was wohin gehört“ für `src/shared/cli-calls/`, `src/main/cli-calls/`, `src/main/ports/agent-cli.ts`; `ClaudeProcess` ist nicht mehr genannt.
  - Prüfung: standard · Inhalt mit dem Code verglichen · manual
- [ ] Rezept: Schritte für Katalog, Rollen der Einträge, Aufzeichnung unter `fixtures/cli-aufrufe/`, Text der Folge, Programmsuche; Schritt 2 des heutigen Rezepts verweist darauf.
  - Prüfung: review · Rezept an einem Fake-Anbieter durchgegangen · manual
- [ ] Inventar `research/inventar.md` als Stand vor der Migration markiert; `docs/breaking-changes.md` nennt `cli-calls.json`.
  - Prüfung: standard · Inhalt verglichen · manual

## Comments
