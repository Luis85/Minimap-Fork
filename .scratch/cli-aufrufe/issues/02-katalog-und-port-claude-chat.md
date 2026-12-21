# 02: Katalog, Zusammensetzung und Port `AgentCli`, mit dem nativen Chat von Claude

**What to build:** Der Aufrufkatalog in `src/shared/cli-calls/`, die reine Zusammensetzung, der Port `AgentCli` und der Startdienst `src/main/cli-calls/`; als erste Wege laufen `claude.chat` und `claude.sealed-review` darüber, mit genau den heutigen Argumenten.

**Type:** task

**Blocked by:** 01

**Status:** ready-for-agent — die Arbeit an `claudeSafeMode` kommt über einen Merge von `feature/agenten-zugriff` in `feature/cli-aufrufe`; erst deren Stand ist die Grundlage der Aufzeichnung

## Abnahmekriterien

- [ ] Katalog mit Einträgen `flag`, `config`, `settings-key`, `env`, `rpc` und Rollen `protocol`, `policy`, `call`, je Eintrag `id`, Vorgabe und Schlüssel im Katalog der Texte (de und en); `--safe-mode` ist `policy` mit Vorgabe „entfernt“; die Allowlist und Minimaps eigene Variablen (`MINIMAP_MCP_TOKEN/_PORT`, `MINIMAP_AGENT_TOKEN/_DOOR`) sind `env` mit Rolle `protocol`, Tokens `secret`.
  - Prüfung: standard · Unit-Test des Katalogs: jede ID eindeutig, jeder Text in beiden Sprachen · manual
- [ ] `composeCall` ist rein und liefert `CallPlan` oder `Refused<CliCallReason>` aus der geschlossenen Menge der Spec; keine Ausnahme. Es nimmt schon Zusatzvariablen je Weg als Eingabe (leer bis 08) und setzt Protokollvariablen zuletzt; ein Name, der eine feste Variable trifft, ergibt `flag-locked`.
  - Prüfung: standard · Tests je Grund, dazu: Zusatzvariable `MINIMAP_AGENT_TOKEN` → `flag-locked`, `HTTPS_PROXY` steht in `env` · manual
- [ ] `claude.chat` und `claude.sealed-review` starten über den Startdienst; `adapters/claude-native/request.ts` und `sealed-review.ts` bauen keine Argumente und keine Umgebung mehr selbst. Den Prompt nimmt der Startdienst als `ComposedInput` (bis 16 aus dem heutigen Code, unverändert).
  - Prüfung: review · Kein `spawn` und keine Argumentliste mehr in den Adaptern (Suche im Code) · manual
- [ ] Der Aufruf ist Argument für Argument der Stand nach der Arbeit an `claudeSafeMode` (dort ist `--safe-mode` eine Option, Vorgabe aus): aufgezeichnet vor dieser Migration unter `fixtures/cli-aufrufe/`, der Wortlaut des Prompts als undurchsichtiger Wert `<prompt>` (den prüft das Prompt-Modul, 16), die Tests aus `tests/unit/main/adapters/claude-native/` bleiben ohne Änderung der Erwartung grün.
  - Prüfung: standard · Vergleichstest gegen die Aufzeichnung · manual
- [ ] Bis 08 nimmt die Zusammensetzung die Einstellung `claudeSafeMode` als Eingabe für den Eintrag `safe-mode`; eingeschaltet setzt der Chat `--safe-mode` wie vor der Migration.
  - Prüfung: standard · Test mit `claudeSafeMode` an und aus · manual
- [ ] Die Pflichtliste für `--help` entsteht aus der wirksamen Zusammensetzung; ohne `--safe-mode` wird es nicht verlangt.
  - Prüfung: standard · Test mit Hilfetext ohne `--safe-mode`: Chat bleibt verfügbar · manual
- [ ] Der veraltete Kommentar „no MCP servers offered to the CLI“ ist weg.
  - Prüfung: standard · Kommentar fehlt · manual

## Comments
