# 04: Die Wege von Codex über den Startdienst

**What to build:** `codex.chat` (App Server), `probe`, `terminal` und `quota` stehen im Katalog, mit den `-c`-Schlüsseln als `config`-Einträgen und `approvalPolicy`/`sandbox`/`sandboxPolicy` als `rpc` (nur lesend, Q7), und starten über den Startdienst wie heute; dazu eine neue Probe `--help` (Q9).

**Type:** task

**Blocked by:** 02

**Status:** ready-for-agent

## Abnahmekriterien

- [ ] `adapters/codex/process.ts`, `protocol.ts`, `terminal.ts` und `quota/codex.ts` bauen keine Argumente und keine Umgebung mehr selbst.
  - Prüfung: review · Keine eigene Argumentliste mehr in diesen Dateien · manual
- [ ] Aufrufe genau wie heute, auch `CODEX_HOME`, `ACCESS_TOKEN` (gekürzt in der Vorschau, beide feste `env`-Einträge) und das Erben der ganzen Umgebung im Kontingent: Aufzeichnung unter `fixtures/cli-aufrufe/`, `codex/{process,access}.test.ts` ohne Änderung der Erwartung grün. Die neue Probe ist Ergänzung, nicht Teil der Aufzeichnung.
  - Prüfung: standard · Vergleichstest je Weg · manual
- [ ] Jeder `-c`-Schlüssel ist ein eigener Eintrag mit Rolle; `app-server --listen stdio://` ist `protocol`.
  - Prüfung: standard · Unit-Test des Katalogs · manual
- [ ] `rpc`-Einträge sind lesend: `approvalPolicy` und `sandboxPolicy` folgen dem Chat-Profil wie in `codex/turn.ts:21-38`, `bind` (`runtime.ts:146`) wie heute; eine Abweichung darauf ergibt `flag-locked`. Die Vorschau zeigt sie je Profil.
  - Prüfung: standard · Test: Vorschau je Profil, Abweichung abgewiesen · manual
- [ ] Neue Probe `--help` für Codex, je Weg die Hilfe seines Unterbefehls (`codex app-server --help` für Chat und Kontingent, `codex --help` für das Terminal, Q14), Ergebnis je Programm und Version im Speicher; ein Zusatzargument, das dort fehlt, ergibt `flag-unknown` vor dem Start; `-c`-Schlüssel werden nicht über `--help` geprüft; ohne lesbare Hilfe gilt „nicht prüfbar“, kein `flag-unknown`.
  - Prüfung: standard · Tests mit Fake-Hilfe: bekanntes, unbekanntes Flag, keine Hilfe · manual
- [ ] Der Chat bleibt auf Windows x64 begrenzt; sonst `path-unsupported`.
  - Prüfung: standard · Test je System · manual

## Comments
