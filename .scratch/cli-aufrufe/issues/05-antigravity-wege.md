# 05: Die Wege von Antigravity über den Startdienst

**What to build:** `antigravity.turn`, `probe`, `terminal` und `quota` stehen im Katalog und starten über den Startdienst, mit den heutigen Argumenten und der heutigen Umgebung.

**Type:** task

**Blocked by:** 02

**Status:** ready-for-agent

## Abnahmekriterien

- [ ] `gemini-provider/turns.ts`, `cli.ts`, `interactive.ts` und `quota/index.ts` bauen keine Argumente mehr selbst.
  - Prüfung: review · Keine eigene Argumentliste mehr in diesen Dateien · manual
- [ ] Aufrufe genau wie heute: Aufzeichnung unter `fixtures/cli-aufrufe/`, `gemini-provider/{turns,interactive}.test.ts` ohne Änderung der Erwartung grün.
  - Prüfung: standard · Vergleichstest je Weg · manual
- [ ] `--output-format stream-json`, `--print`, `--json-schema` und `--print-timeout` sind `protocol`, `--disable-slash-commands` ist `policy`, Modell, Modus und Effort sind `call`.
  - Prüfung: standard · Unit-Test des Katalogs · manual

## Comments
