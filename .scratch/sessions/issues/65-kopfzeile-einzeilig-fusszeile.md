# 65: Einzeilige Kopfzeile, Angaben in der Fußzeile des Feldes

**What to build:** Die Kopfzeile eines Session-Feldes wird einzeilig (Titel, Status als Wort, Knöpfe). Die Angaben der Session stehen in einer neuen Fußzeile unter dem Terminal, aufgebaut wie die Statuszeile von Claude Code. Spezifikation: [specs/fusszeile.md](../specs/fusszeile.md).

**Type:** feature

**Blocked by:** kosten/02, kosten/03 (Kontext, Tokens, Kosten)

**Status:** needs-triage

## Abnahmekriterien

- [ ] Die Kopfzeile ist eine Zeile: Zeichen, Titel, Status als Wort mit Punkt, rechts Raster-Popup, Vergrößern, ⋯, ✕. Unter 330 px stehen Raster-Popup und Vergrößern nur im ⋯-Menü.
- [ ] Die Fußzeile zeigt Anbieter, Model, Worktree mit Zustand und Commits voraus, Subagents, das verknüpfte Ticket und die Zahl zur Prüfung.
- [ ] Die Fußzeile spiegelt Kontext (Prozent, Tokens), Kosten sowie Session- und Wochen-Limit, sobald es eine Quelle gibt; ohne Quelle fällt die Angabe weg, ohne „–“.
- [ ] Ein Limit ab 90 % zeigt ⚠, kräftigeren Balken und fette Zahl, ohne Statusfarbe.
- [ ] Die Fußzeile lässt sich auf eine Zeile einklappen.
- [ ] In schmalen Feldern fallen Angaben in fester Reihenfolge weg; Kontext und Ticket bleiben.
- [ ] Minimap ändert weder die Statuszeile noch die Konfiguration von Claude Code.

## Comments

- 2026-12-18: Clickdummy unter [prototype/fusszeile/](../prototype/fusszeile/README.md), `npm run clickdummy -- sessions/fusszeile`.
