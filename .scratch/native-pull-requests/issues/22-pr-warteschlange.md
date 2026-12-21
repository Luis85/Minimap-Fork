---
stage: build
---

# 22: Freigegebene Tickets nach PR-Priorität starten

**What to build:** Für freie Plätze zählen zuerst geeignete Tickets des am höchsten priorisierten markierten PRs. Sperren bleiben wirksam.

**Type:** task

**Status:** ready-for-agent

## Abnahmekriterien

- [ ] Für freie Plätze zählen zuerst geeignete Tickets des am höchsten priorisierten markierten PRs. Sperren bleiben wirksam.
- [ ] Vor dem Start werden Freigabe und Quellstand erneut geprüft. Laufende Arbeit wird weder unterbrochen noch doppelt gestartet.

## Comments

Grundlage sind die [Entscheidungen zum Inkrement](../specs/inkrement-planen.md).

Der lokale Integrationslauf `npm run check` scheiterte in `pr-automation.test.ts` mit `TS2345: Type 'string' is not assignable to type 'EntryPath'`. Die Testdaten verwenden jetzt `entryPath`. Die Typprüfung in `npm run check:fast` bestand danach.

[CI](https://github.com/MichaelKayos/Minimap/actions/runs/50842799864) meldete in ESLint `File has too many lines (405). Maximum allowed is 400`. Die Verdrahtung liegt jetzt bei den übrigen Autopilot-Diensten.
