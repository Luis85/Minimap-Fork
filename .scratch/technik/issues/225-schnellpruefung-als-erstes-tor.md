---
stage: build
---

# 225: Schnellprüfung als erstes Tor der CI

**What to build:** Ein Job „Schnellprüfung“ auf `ubuntu-latest` prüft `format:check`, `oxlint`, die Typprüfung und fallow ohne Coverage (Dead Code, Zyklen, Grenzen, Duplikate). Alle übrigen Jobs beider Workflows hängen mit `needs` an ihm, und die Schritte, die er abdeckt, entfallen dort. Spec: `.scratch/technik/specs/ci-tempo.md` (Entscheidung 1).

**Type:** task

**Status:** ready-for-agent

## Abnahmekriterien

- [ ] `checks.yml` und `electron-e2e.yml` haben einen Job „Schnellprüfung“; jeder andere Job hat ihn in `needs`.
- [ ] Ein npm-Skript (z. B. `quality:static`) führt die fallow-Blöcke ohne Coverage aus. CRAP und Komplexität mit Coverage bleiben im Job mit `npm test`.
- [ ] Ein Formatfehler oder ein ungenutzter Export lässt den Lauf nach höchstens etwa 4 Minuten rot werden. Gemessen im PR.
- [ ] `docs/electron-testing.md` (oder die CI-Doku) beschreibt die neue Reihenfolge.

## Comments
