# 05: Die Wege von Antigravity über den Startdienst

**What to build:** `antigravity.turn`, `probe`, `terminal` und `quota` stehen im Katalog und starten über den Startdienst, mit den heutigen Argumenten und der heutigen Umgebung; dazu eine neue Probe `agy --help` (Q9).

**Type:** task

**Blocked by:** 02

**Status:** ready-for-agent

## Abnahmekriterien

- [ ] `gemini-provider/turns.ts`, `cli.ts`, `interactive.ts` und `quota/index.ts` bauen keine Argumente mehr selbst.
  - Prüfung: review · Keine eigene Argumentliste mehr in diesen Dateien · manual
- [ ] Aufrufe genau wie heute (die neue Probe ist Ergänzung, nicht Teil der Aufzeichnung): Aufzeichnung unter `fixtures/cli-aufrufe/`, Prompt als `<prompt>`, `gemini-provider/{turns,interactive}.test.ts` ohne Änderung der Erwartung grün.
  - Prüfung: standard · Vergleichstest je Weg · manual
- [ ] Neue Probe `agy --help`, Ergebnis je Programm und Version im Speicher; ein Zusatzargument, das dort fehlt, ergibt `flag-unknown` vor dem Start; ohne lesbare Hilfe „nicht prüfbar“.
  - Prüfung: standard · Tests mit Fake-Hilfe: bekanntes, unbekanntes Flag, keine Hilfe · manual
- [ ] `--output-format stream-json`, `--print`, `--json-schema` und `--print-timeout` sind `protocol`, `--disable-slash-commands` ist `policy`, Modell, Modus und Effort sind `call`.
  - Prüfung: standard · Unit-Test des Katalogs · manual

## Comments
- 2026-12-21 (Umsetzung, Writer): Wege `antigravity.turn`, `probe`, `terminal`, `quota` in `src/shared/cli-calls/antigravity.ts`; Aufzeichnung vor der Migration unter `fixtures/cli-aufrufe/antigravity-*` (Turn, fünf Proben, Terminal, Kontingent), seither byte-gleich. Der Turn startet über `createCliCalls` mit einem Port über `agy` (Zusammenbau gibt `launch`); Proben, Terminal und Kontingent nehmen ihre Argumente über `composeCall` aus dem Katalog, bis der Port `run`/`terminal` (03/07) hat. Zusammensetzung additiv erweitert (`joined`, `takes`, `perCall`, Art `argument`, Wege ohne Eingabe; Eingabe nach den Zusatzargumenten). Probe `agy --help` je Programm und Version im Speicher, nur gefragt, wenn Zusatzargumente da sind; ohne lesbare Hilfe keine Prüfung. Die Umgebung des Terminals (Worktree) bleibt außerhalb der Zusammensetzung.
- 2026-12-22 (Fixer, Review PR #315): Proben von `agy` nehmen die Abweichungen von `antigravity.probe` (`adapters/gemini-provider/cli.ts`); `antigravity.quota` prüft Zusätze gegen `agy --help` (`adapters/quota/index.ts`).
