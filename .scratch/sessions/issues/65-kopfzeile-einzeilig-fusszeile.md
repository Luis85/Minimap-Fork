# 65: Einzeilige Kopfzeile, Angaben in der Fußzeile des Feldes

**What to build:** Die Kopfzeile eines Session-Feldes wird einzeilig (Titel, Status als Wort, Knöpfe). Die Angaben der Session stehen in einer neuen Fußzeile unter dem Terminal, aufgebaut wie die Statuszeile von Claude Code. Spezifikation: [specs/fusszeile.md](../specs/fusszeile.md).

**Type:** feature

**Blocked by:** kosten/02, kosten/03 (Kontext, Tokens, Kosten), kosten/11 (Limits)

**Status:** needs-triage

## Abnahmekriterien

- [ ] Die Kopfzeile ist eine Zeile: Zeichen, Titel, Status als Wort mit Punkt, rechts Raster-Popup, Vergrößern, ⋯, ✕. Unter 330 px stehen Raster-Popup und Vergrößern nur im ⋯-Menü.
- [ ] Die Fußzeile zeigt Anbieter, Model, Worktree mit Zustand und Commits voraus, Subagents und das verknüpfte Ticket.
- [ ] Aufwand des aktiven Feldes und die Zahl zur Prüfung im Board stehen einmal rechts in der Titelzeile des Fensters.
- [ ] Die Fußzeile spiegelt Kontext (Prozent, Tokens), Kosten sowie Session- und Wochen-Limit, sobald es eine Quelle gibt; ohne Quelle fällt die Angabe weg, ohne „–“.
- [ ] Ein Limit ab 90 % zeigt ⚠, kräftigeren Balken und fette Zahl, ohne Statusfarbe.
- [ ] Die Fußzeile hat zwei Zeilen und lässt sich auf eine einklappen; jedes Feld merkt sich die Wahl über einen Neustart hinweg.
- [ ] In schmalen Feldern fallen Angaben in fester Reihenfolge weg; Kontext und Ticket bleiben.
- [ ] Minimap ändert weder die Statuszeile noch die Konfiguration von Claude Code.

## Comments

- 2026-12-18: Clickdummy unter [prototype/fusszeile/](../prototype/fusszeile/README.md), `npm run clickdummy -- sessions/fusszeile`.
- 2026-12-18: Runde 2: zwei Zeilen als Vorgabe, je Feld gemerkt; Aufwand und Board in die Titelzeile des Fensters; Limits nach Recherche in kosten/11 (Entscheidungen 7–9 der Spezifikation).
