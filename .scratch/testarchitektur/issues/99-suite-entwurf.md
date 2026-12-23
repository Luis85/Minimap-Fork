# 99: Suite Entwurf und zwei Tore

**What to build:** Ein Push auf einen Entwurf fährt nur das erste Tor, den Build mit PTY, die betroffenen Unit-Tests und die betroffenen E2E; das Ergebnis heißt `Entwurf grün`.

**Type:** task

**Blocked by:** 96, infrastructure/31

**Status:** needs-triage

Plan: [Teststufen](../specs/teststufen.md) · Entscheidungen 6, 7, 9, 10

**Anforderungen:** A1, A6, A8

Wartet auf den Merge von PR 332 (dort liegt 96). Betrifft `checks.yml`, `schnellpruefung.yml`, `electron-e2e-plattform.yml`, `scripts/lib/ci-umfang.mjs` und `scripts/quality/e2e-auswahl.mjs`. `CI grün` steht als Bedingung für Entwürfe in `AGENTS.md`, `docs/agents/issue-tracker.md`, `docs/electron-testing.md`, `docs/wertstrom/gates.md` und mehreren Skills; `scripts/lib/nachtlauf.mjs` nimmt den Namen aus.

## Abnahmekriterien

- [ ] Ein Entwurf startet weder Probe, Coverage, Node 26, Paket noch einen Job unter Windows oder macOS
  - Prüfung: standard · `tests/unit/scripts/ci-workflows.test.ts` · manual
- [ ] Unit-Tests im Entwurf sind die von der Änderung gegen die Basis betroffenen; bei Änderungen an Abhängigkeiten oder Testkonfiguration laufen alle
  - Prüfung: standard · Unit-Test der Auswahl · manual
- [ ] Die E2E im Entwurf läuft in höchstens zwei Teilen, auch wenn die ganze Stufe gewählt ist
  - Prüfung: standard · `e2e-auswahl`-Test · manual
- [ ] Das erste Tor prüft ESLint für geänderte Dateien
  - Prüfung: standard · Verstoß gegen `max-lines` macht das Tor rot · manual
- [ ] Der Sammeljob heißt im Entwurf `Entwurf grün` und sonst `CI grün`; nach `ready_for_review` gilt am selben Commit kein `CI grün` aus dem Entwurf
  - Prüfung: critical · Probe an einem echten PR · manual
- [ ] Drei Entwürfe kosten je Push höchstens 40 Runner-Minuten
  - Prüfung: standard · drei Lauf-IDs unter Comments · manual
- [ ] Regeln und Skills nennen, welches Tor wofür zählt
  - Prüfung: review · keine Stelle verlangt `CI grün` von einem Entwurf · manual

## Comments
