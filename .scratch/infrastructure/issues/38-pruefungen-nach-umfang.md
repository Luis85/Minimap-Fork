# 38: Lokale Prüfungen nach Umfang

**What to build:** `npm run check:fast` und `npm run quality:change` lassen aus, was die Änderung nicht betreffen kann.

**Type:** task

**Blocked by:** None

**Status:** needs-triage

## Abnahmekriterien

- [ ] Ändert der Zweig nur Dateien, die weder Code noch Konfiguration sind, entfallen Typecheck und fallow, und die Ausgabe nennt das.
- [ ] Bei einer Änderung an Code oder Konfiguration laufen dieselben Prüfungen wie heute.
- [ ] Tests, die Skills, Doku oder Workflows lesen, laufen weiter, wenn eine dieser Dateien geändert ist.
- [ ] Die CI prüft unverändert alles.

## Comments

- 23.12.2026: aus der [Retro zu PR 330](../../../docs/retros/pr-feature-wertstrom-73e0668.md), Verbesserung 3.
