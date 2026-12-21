---
stage: build
---

# 23: Neue Arbeit auf den persönlichen Stand lenken

**What to build:** Eine explizite Auswahl hat Vorrang. Ohne Wahl verwendet neue Arbeit die persönliche Kopie und den zugehörigen Stand.

**Type:** task

**Status:** ready-for-agent

## Abnahmekriterien

- [ ] Eine explizite Auswahl hat Vorrang. Ohne Wahl verwendet neue Arbeit die persönliche Kopie und den zugehörigen Stand.
- [ ] Ein unsicherer Abgleich weicht niemals still auf main aus. Bestehende Sessions bleiben gebunden.

## Comments

Grundlage sind die [Entscheidungen zum Inkrement](../specs/inkrement-planen.md).

Der lokale Integrationslauf `npm run check` scheiterte in `pr-automation.test.ts` mit `TS2345: Type 'string' is not assignable to type 'EntryPath'`. Die Testdaten verwenden jetzt `entryPath`. Die Typprüfung in `npm run check:fast` bestand danach.

[CI](https://github.com/MichaelKayos/Minimap/actions/runs/50842799864) meldete in Coverage und fallow `PersonalWorkContext.vue:12 open`. Der neue Klicktest prüft Kopie und Arbeitsstand. Alle zehn Tests in `personal-target.test.ts` bestanden.
