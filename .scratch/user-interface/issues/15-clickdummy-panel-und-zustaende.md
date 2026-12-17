---
stage: build
---

# 15: Clickdummy-Werkbank: Panel „Prototyp“, Hash-Zustände und Lastdaten

**Früher:** `technik/250`

**What to build:** Das Kit bietet die Bausteine, die der Skill `ui-clickdummy` heute von Hand verlangt: Zustände über Hash-Links, ein Panel „Prototyp“ und einen zweiten Datensatz für Last.

Plan: [Clickdummy-Werkbank](../specs/clickdummy-werkbank.md). Entscheidung 5.

**Type:** task

**Blocked by:** 14

**Status:** needs-triage

## Abnahmekriterien

- [ ] Ein Clickdummy meldet benannte Zustände an. `#<zustand>` (auch mit `&panel`) öffnet ihn direkt, und ein Wechsel schreibt den Hash.
- [ ] Ein ruhiger Knopf „Prototyp“ öffnet ein Seitenpanel. Es zeigt ein Protokoll der Schreibzugriffe aus dem falschen Transport (Kanal, Datei, Inhalt), Schalter für vom Clickdummy gemeldete Randfälle und „Zurücksetzen“, das auch localStorage leert.
- [ ] Ein zweiter Datensatz für Last ist über einen Schalter und `#last` erreichbar.
- [ ] Das Panel liegt außerhalb der App-Fläche und nutzt die Stile der App. Seine Texte stehen nicht im Katalog der App.
- [ ] Unit-Tests für Hash, Protokoll und Zurücksetzen; `npm run check` grün.

## Comments

2026-12-17 (Orchestrator): Gebaut in Welle 2 (9d7d5be6a, 9f101233f, 346159d59), Prüfung am Ende. Vitest-Projekt `clickdummy` 32/32, ESLint und quality:change grün; oxlint in check:fast einmal aus Speichermangel abgebrochen, einzeln grün. API: `mountClickdummy({ root, data, loadData, states, edgeCases, language })`, `useClickdummy()`. Randfälle stehen auch im Hash und laden neu.
