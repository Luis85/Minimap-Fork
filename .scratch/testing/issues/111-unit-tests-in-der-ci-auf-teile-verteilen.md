# 111: Unit-Tests in der CI auf Teile verteilen

**What to build:** Die Vitest-Läufe der CI (Linux mit Coverage, „Plattform“ unter Windows und macOS) laufen in Teilen nebeneinander; die Coverage für fallow wird aus den Teilen zusammengeführt.

**Type:** task

**Status:** ready-for-agent

Aus dem [Review der Testsuite](../../../docs/review/testsuite-review-2026-12-18.md), Befund 4. Gemessen am 17. Dezember: `npm test` unter Linux 305 s (Tests 60 %, Import 15 %, Umgebung 13 %), `vitest run` unter Windows 445 s und macOS 458 s, je ein Job.

## Abnahmekriterien

- [ ] Linux fährt `vitest run --shard=<i>/<n> --reporter=blob` in `n` Jobs; ein Sammeljob führt mit `--merge-reports` zusammen und erzeugt `coverage/coverage-final.json` wie bisher.
  - Prüfung: standard · `npm run quality:health` liest dieselbe Coverage wie vorher (Stichprobe dreier Dateien) · manual
- [ ] Die Jobs „Plattform“ fahren ihre Tests in Teilen; `npm run test:pty` bleibt ein Schritt.
  - Prüfung: standard · Lauf unter Windows und macOS grün · manual
- [ ] Gemessen und hier notiert: Wandzeit des PR-Laufs vorher und nachher, Runner-Minuten vorher und nachher.
  - Prüfung: review · Zahlen aus drei Läufen · manual
- [ ] „CI grün“ hängt an allen Teilen und dem Sammeljob.
  - Prüfung: standard · ein roter Teil macht das Tor rot · manual

## Comments
