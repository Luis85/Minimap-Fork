# 37: Echte Befunde von geschätzten trennen

**What to build:** `npm run quality:change` zeigt getrennt, welche neuen Befunde sicher sind und welche nur auf geschätzter Coverage beruhen.

**Type:** task

**Blocked by:** None

**Status:** needs-triage

## Abnahmekriterien

- [ ] Neue Befunde stehen zuerst, geerbte nur als Zahl.
- [ ] Befunde, die allein aus geschätzter Coverage kommen, stehen in einer eigenen Gruppe und lassen den Lauf nicht scheitern.
- [ ] Ein sicherer neuer Befund beendet den Lauf weiter mit 1, auch in Testdateien.
- [ ] Ein Test belegt die Aufteilung an einem Bericht mit beiden Arten.

## Comments

- 23.12.2026: aus der [Retro zu PR 330](../../../docs/retros/pr-feature-wertstrom-73e0668.md), Verbesserung 2.
