---
stage: build
---

# 20: Persönlichen Arbeitsstand sicher bereitstellen

**What to build:** Ohne anderes Ziel stehen persönlicher Arbeitsstand, Worktree, Branch workspaces/<username> und lokaler Draft zur Verfügung.

**Type:** task

**Status:** ready-for-agent

## Abnahmekriterien

- [ ] Ohne anderes Ziel stehen persönlicher Arbeitsstand, Worktree, Branch workspaces/<username> und lokaler Draft zur Verfügung.
- [ ] Ein Fast-Forward läuft nur für freie saubere Kopien. Abweichungen werden gemeldet, ohne fremde Arbeit anzutasten.

## Comments

Grundlage sind die [Entscheidungen zum Inkrement](../specs/inkrement-planen.md).

Der lokale Integrationslauf `npm run check` scheiterte in `pr-automation.test.ts` mit `TS2345: Type 'string' is not assignable to type 'EntryPath'`. Die Testdaten verwenden jetzt `entryPath`. Die Typprüfung in `npm run check:fast` bestand danach.

Sieben Git-Tests mit eigenen Testprojekten bestanden. In der laufenden App erschien der persönliche Draft als „Unveröffentlicht“. Der Hauptordner blieb sauber auf main.
