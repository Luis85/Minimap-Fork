# 103: Suite für Plattform-Eigenes

**What to build:** Tests, deren Ergebnis vom Betriebssystem abhängt, laufen als eigene Suite unter Windows und macOS, ohne die übrigen Unit-Tests.

**Type:** task

**Status:** needs-triage

Plan: [Teststufen](../specs/teststufen.md) · Entscheidungen 1, 2

**Anforderungen:** A4

Endung `*.platform.test.ts`, eigenes Projekt in `vitest.config.ts`. Kandidaten: 20 Stellen mit `skipIf` oder `runIf` und die Nutzer von `tests/support/skip.ts`, dazu die Konformitätssuiten für Dateien und Beobachter sowie Tests mit echtem Pfad, Recht, Prozess oder Shell. Tests, die eine Plattform nur als Fake wählen, gehören nicht dazu.

## Abnahmekriterien

- [ ] `npx vitest run --project platform` fährt nur diese Suite
  - Prüfung: standard · Lauf unter Windows und macOS · manual
- [ ] Ein Test, der nach dem echten Betriebssystem überspringt und die Endung nicht hat, macht den Lint-Test rot
  - Prüfung: standard · Test unter `tests/lint/`, rot und grün · manual
- [ ] Unter Linux läuft jeder Test der Suite weiter genau einmal
  - Prüfung: standard · Zahl der Tests vorher und nachher gleich · manual
- [ ] Die Windows-Fehler der letzten Nachtläufe in „Plattform-Tests“ sind durchgesehen: gehört der Fall in die Suite oder nicht
  - Prüfung: review · Liste unter Comments · manual
- [ ] Der Skill `testing` und `docs/architecture.md` sagen, wann ein Test hineingehört
  - Prüfung: review · Regel mit Beispiel · manual

## Comments
