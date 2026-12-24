# 17: Die Zone des Rahmens mit Erlaubnisliste

**What to build:** fallow prüft die Grenze des Rahmens nach der „Einteilung“; die heutigen Importe in Bereiche stehen auf einer Erlaubnisliste, die nur schrumpfen darf.

**Type:** task

**Blocked by:** 16

**Status:** ready-for-agent

Plan: [App-Rahmen als reine Hülle](../specs/app-rahmen-als-huelle.md) · Stufe 0 · Entscheidungen 1, 4, 9, 27

**Anforderungen:** A1

**Geteilte Dateien:** `.fallowrc.jsonc` (5 Lint-Tests lesen sie).

## Abnahmekriterien

- [ ] Die Zone des Rahmens in `.fallowrc.jsonc` deckt `components/frame`, `ui`, `start`, `setup`, `search`, `extensions`, `frame/*.ts`, `App.vue`, die 10 app-weiten Dialoge und `sessions/BackgroundStatus.vue`; heute deckt sie nur `components/frame/**/*.vue`.
  - Prüfung: standard · Zone gegen die Tabelle „Einteilung“ abgeglichen · manual
- [ ] Ein neuer Import aus der Zone in eine Komponente, ein reines Modul, einen Store oder ein Composable eines Bereichs lässt `npm run quality:change` scheitern.
  - Prüfung: standard · Probe-Import in einem Wegwerf-Commit ist rot · manual
- [ ] Die Erlaubnisliste liegt je Zielbereich in einer eigenen Datei, ein Eintrag je Zeile: Umzüge verschiedener Bereiche laufen nebeneinander und ändern so nie dieselbe Datei.
  - Prüfung: standard · Ein Bereich, eine Datei; der Test liest alle Dateien des Ordners · test
- [ ] Die heutigen Importe (Nachzählung: 205 in 72 Dateien, dazu die 16 Fachdateien im Rahmen) stehen als Erlaubnisliste im Repo. Ein Test scheitert, wenn ein Eintrag dazukommt oder ein Eintrag bleibt, dessen Import es nicht mehr gibt.
  - Prüfung: standard · Unit-Test, rot bei neuem und bei verwaistem Eintrag · test
- [ ] Der Ausgangswert steht im Plan unter „Ziel“ mit dem Datum der Messung.
  - Prüfung: standard · Zeilen der Ziel-Tabelle nachgeführt · manual

## Comments

- 2026-12-24, geschnitten mit `slice-tickets` aus dem Plan „App-Rahmen als reine Hülle“.
