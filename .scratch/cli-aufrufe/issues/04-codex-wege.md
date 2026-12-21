# 04: Die Wege von Codex über den Startdienst

**What to build:** `codex.chat` (App Server), `probe`, `terminal` und `quota` stehen im Katalog, mit den `-c`-Schlüsseln als `config`-Einträgen und `approvalPolicy`/`sandbox` als `rpc`, und starten über den Startdienst wie heute.

**Type:** task

**Blocked by:** 02

**Status:** ready-for-agent

## Abnahmekriterien

- [ ] `adapters/codex/process.ts`, `protocol.ts`, `terminal.ts` und `quota/codex.ts` bauen keine Argumente und keine Umgebung mehr selbst.
  - Prüfung: review · Keine eigene Argumentliste mehr in diesen Dateien · manual
- [ ] Aufrufe genau wie heute, auch `CODEX_HOME`, `ACCESS_TOKEN` (gekürzt in der Vorschau) und das Erben der ganzen Umgebung im Kontingent: Aufzeichnung unter `fixtures/cli-aufrufe/`, `codex/{process,access}.test.ts` ohne Änderung der Erwartung grün.
  - Prüfung: standard · Vergleichstest je Weg · manual
- [ ] Jeder `-c`-Schlüssel ist ein eigener Eintrag mit Rolle; `app-server --listen stdio://` ist `protocol`.
  - Prüfung: standard · Unit-Test des Katalogs · manual
- [ ] Der Chat bleibt auf Windows x64 begrenzt; sonst `path-unsupported`.
  - Prüfung: standard · Test je System · manual

## Comments
