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
- 2026-12-22 (Umsetzung, Writer): `docs/architecture.md` nennt `src/shared/cli-calls/`, `src/main/cli-calls/`, `src/main/ports/agent-cli.ts` sowie die Adapter `platform/agent-cli.ts` und `agent-programs/` (Zeilen und Absatz unter „Was wohin gehört“); `ClaudeProcess` steht dort nicht, im Code ist es aber noch die Grundlage von `claudeAgentCli` (`src/main/adapters/platform/agent-cli.ts`). Das Rezept `docs/howto/agent-provider.md` hat den Abschnitt „Aufrufwege in den Katalog tragen“ (Katalog, Rollen, Text, Programmsuche, Probe `--help`, Adapter, Aufzeichnung unter `fixtures/cli-aufrufe/`), Schritt 2 verweist darauf. Das Inventar ist als Stand vor der Migration markiert, `docs/breaking-changes.md` nennt `cli-calls.json` (Einträge von 07 und 08 und neu die Zeile unter „Formate auf der Platte“). Abweichungen von der Spec, die das Rezept beschreibt, wie der Code es tut: kein `AgentCli.locate` (Suche in `AgentPrograms` und `createProgramLookup`), kein `program` im `CallPlan`, Codex startet seinen Prozess selbst über `composeCall`, kein Text der Folge je Eintrag (nur `cliCalls.loosens` für Profile). Rezept nicht an einem Fake-Anbieter durchgegangen, sondern gegen `antigravity.ts` und die Closed-Union-Stellen im Code geprüft.
