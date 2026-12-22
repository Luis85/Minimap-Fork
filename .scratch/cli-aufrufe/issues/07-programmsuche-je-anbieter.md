# 07: Eine Programmsuche je Anbieter, mit gewähltem Pfad und Zurücksetzen

**What to build:** `AgentCli.locate(provider)` sucht Claude, Codex und `agy` an einer Stelle; ein gewählter Pfad je Anbieter überspringt die Suche, „Zurücksetzen“ kehrt zu automatisch zurück. Das ersetzt die zwei Suchen nach `agy` und die Einstellung der Codex-Terminals.

**Type:** task

**Blocked by:** 03, 04, 05

**Status:** ready-for-agent

## Abnahmekriterien

- [ ] Eine Suche je Anbieter; alle Wege eines Anbieters nehmen sie, auch das Kontingent von Antigravity (`quota/index.ts:71` sucht nicht mehr selbst) und die Proben `--help` (03–05).
  - Prüfung: review · Keine zweite Suche im Code · manual
- [ ] `HostPlatform.findClaude` geht in `locate` auf; der Rückfall über die Login-Shell bei Alias oder Funktion (ADR 0007) bleibt, `claude.exe` vor `.cmd` unter Windows.
  - Prüfung: standard · `platform/{win32,darwin,linux}.test.ts` grün · manual
- [ ] Legt die Datei `cli-calls.json` an (`APP_FILES.cliCalls`, `version`, Valibot-Schema mit `programs`; `paths` kommt in 08 dazu).
  - Prüfung: standard · Test: fehlende, kaputte und neuere Datei · manual
- [ ] Gewählter Pfad je Anbieter in `cli-calls.json` (`programs`), nur aus dem Dateidialog, geprüft mit Version; ein unpassender Pfad ergibt `program-incompatible`, ein fehlendes Programm `program-missing`.
  - Prüfung: standard · Tests je Grund; Route nimmt keinen Pfad von der Seite · manual
- [ ] Migration: der Pfad der Codex-Terminals (`file` in `providerSettings`) wird `programs.codex`; ein alter Stand startet weiter mit dem gewählten Pfad, Eintrag in `docs/breaking-changes.md`.
  - Prüfung: standard · Test: Datei von heute gelesen, Pfad bleibt, nach Zurücksetzen automatisch · manual
- [ ] Nachtrag 2026-12-22 (Q30): Ein gewähltes `agy.cmd` gilt unter Windows als gültige Wahl (Start über die Shell); ein gewähltes Codex unter 0.175 ergibt `program-incompatible`.

## Comments
- 2026-12-21 (Umsetzung, Writer): `userData/cli-calls.json` (`APP_FILES.cliCalls`) mit `programs` je Anbieter; Schema und reine Funktionen in `src/shared/cli-calls/overrides.ts` (`readCliCallFile`, `withProgram`, `programVersion`: Claude nennt sich, Codex `codex-cli` ab 0.175, `agy` eine Nummer). Die Suche liegt im Startdienst als `createProgramLookup` (`src/main/cli-calls/programs.ts`: `locate`, `chosen`, `choose`, `reset`; Version einmal je Stand der Datei) über dem Port `AgentPrograms` (`src/main/ports/agent-cli.ts`, Adapter `src/main/adapters/agent-programs/`); die Adapter bekommen `LocateProgram` vom Zusammenbau. `HostPlatform.findClaude` ist `locateClaude(chosen?)`: Login-Shell-Rückfall bleibt (`shell`), `claude.exe` vor `.cmd`, ein gewählter Pfad (auch `.cmd` über ihr Ziel) ersetzt das Gefundene. Entfernt: `findAgyBinary`, die Suche in `quota/index.ts`, `findBinary`/`resolveCodex` von Codex und `file` in `provider-settings.json` (Migration nach `programs.codex`, alter Schlüssel fällt erst nach dem Schreiben weg; Eintrag in `docs/breaking-changes.md`). Kein neuer Vertrag: die Route `providers.executable` (nur Dateidialog) wählt jetzt über die Programmsuche; Wählen für Claude und `agy` hat noch keine Route (Oberfläche 10).
- 2026-12-22 (Interview, Orchestrator): Entscheidung Q30 in der Spec; Nachtrag als offenes Kriterium.
