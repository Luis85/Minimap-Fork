# 11: Roadmap, Themen und Wochenrückblick prüfen

**What to build:** Unter `docs/ueberblick/` stehen eine Roadmap, Erklärdokumente und Wochenrückblicke in einem festen Format. `npm run ueberblick -- pruefen` nennt, was fehlt oder veraltet ist.

**Type:** task

**Status:** claimed

**Blocked by:** 10

**Anforderungen:** A3, A4, A5, A7

Plan: [Überblick behalten](../specs/ueberblick-behalten.md)

## Abnahmekriterien

- [ ] Ein Vorhaben ohne Datum der Entscheidung heißt überall „Vorschlag“.
- [ ] `pruefen` meldet einen Verweis auf ein Epic, einen Bereich oder eine Datei, die es nicht gibt, mit Exit-Code 1.
- [ ] `pruefen` meldet ein Thema, dessen Quellen sich seit `revision` geändert haben, und die letzte Woche ohne Rückblick, ohne Exit-Code 1.
- [ ] Ein Unit-Test hält die eingecheckten Dokumente gültig.
- [ ] Die Roadmap hat einen ersten Entwurf aus Epics und offenen Pull Requests.
