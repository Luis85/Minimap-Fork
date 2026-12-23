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

## Comments
