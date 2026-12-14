# 203: „Suche im Fokus beim Anhängen“ scheitert unter Last

**What to build:** Der E2E-Fall `05b-raster-anhaengen-und-last` › „lässt die Suche im Fokus, wenn das Terminal dahinter fertig anhängt (Feinschliff 25, suche/07)“ hält unter Last nicht: Im parallelen Lauf hing das Terminal in zwei von drei Läufen nicht innerhalb von 20 s an. Einzeln und seriell besteht er.

**Type:** bug

**Status:** needs-triage

## Kontext

Messung: [e2e-messung.md](../research/e2e-messung.md). `tests/e2e/parallel.mjs` wiederholt ihn derzeit einzeln und meldet ihn als „unter Last gescheitert“. Klären, ob die App unter Last zu langsam anhängt (dann ein Befund der App) oder ob der Fall auf etwas wartet, das unter Last später kommt.

## Abnahmekriterien

- [ ] Ursache geklärt: App oder Fall.
- [ ] Drei parallele Läufe ohne Wiederholen dieses Falls.

## Comments
