# 105: Ein Nachtlauf und ein Wochenlauf

**What to build:** Statt drei Nachtläufen gibt es einen, der nur bei neuem Stand von `main` läuft; Flake-Lauf und volle Unit-Tests unter Windows und macOS laufen wöchentlich.

**Type:** task

**Blocked by:** 98, 103

**Status:** needs-triage

Plan: [Teststufen](../specs/teststufen.md) · Entscheidungen 2, 3, 7, 8

**Anforderungen:** A5, A9, A10

„Nachtlauf melden“, `nachstarten.yml` und `scripts/lib/nachtlauf.mjs` hängen an den Namen der Workflows. Die Caches für Windows und macOS füllt heute der nächtliche Lauf von `checks.yml`. Der Zeitplan muss die Verspätung von GitHub einrechnen.

## Abnahmekriterien

- [ ] Der Nachtlauf fährt Plattform-Suite, PTY und Paket, E2E auf drei Systemen, Rauchtest im Browser, Probe und Node 26
  - Prüfung: standard · `ci-workflows`-Test · manual
- [ ] Ohne neuen Commit seit dem letzten vollständigen Nachtlauf startet nur die Abfrage; ein roter Lauf zählt nicht als erledigt
  - Prüfung: standard · Test der Entscheidung · manual
- [ ] Rote Fälle und Eingriffe des Gerüsts werden wie bisher Issues
  - Prüfung: standard · `nachtlauf`-Tests und ein echter Lauf · manual
- [ ] Flake-Lauf und volle Unit-Tests unter Windows und macOS laufen einmal je Woche und von Hand
  - Prüfung: standard · `ci-workflows`-Test · manual
- [ ] Eine Woche lang endet der Nachtlauf vor 6 Uhr UTC
  - Prüfung: standard · Lauf-IDs mit Endzeit · manual
- [ ] README-Screenshots, E2E-Zeiten und Caches entstehen weiter
  - Prüfung: review · je ein Beleg aus einem Lauf · manual

## Comments
