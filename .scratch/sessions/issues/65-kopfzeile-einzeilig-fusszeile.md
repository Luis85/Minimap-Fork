# 65: Einzeilige Kopfzeilen, Angaben der Session in der Fußzeile

**What to build:** Die Kopfzeilen aller Felder werden einzeilig. Bei einer Session stehen Titel, Status als Wort und Knöpfe oben; ihre Angaben (Anbieter, Worktree, Model, Herkunft, Subagents, Ticket) stehen in einer neuen Fußzeile unter dem Terminal, aufgebaut wie die Statuszeile von Claude Code. Die gespiegelten Zahlen folgen in [66](66-fusszeile-gespiegelte-zahlen.md). Spezifikation: [specs/fusszeile.md](../specs/fusszeile.md).

**Type:** feature

**Status:** ready-for-agent

## Abnahmekriterien

- [ ] Die Kopfzeile einer Session ist eine Zeile: Zeichen, Titel, Status als Wort mit Punkt, rechts die Knöpfe wie bisher. Unter 330 px stehen Raster-Popup und Vergrößern nur im ⋯-Menü.
- [ ] Die Kopfzeilen der übrigen Felder (Shell, Git-Diff, entfernte Branches, Worktree-Diff, leeres Feld, native Session) sind ebenfalls einzeilig, gleich hoch wie die einer Session.
- [ ] Unter dem Terminal einer Session steht die Fußzeile in Mono mit `│` als Trenner: Anbieter, Worktree mit Zustand, Model, Herkunft, Subagents (Tooltip mit Namen), verknüpftes Ticket. Fehlt eine Angabe, fehlt sie ganz, ohne „–“.
- [ ] Die Fußzeile steht vom ersten Bild an da, auch während die Session startet: Das Terminal ändert seine Größe nicht, wenn Angaben dazukommen.
- [ ] Die Vorschau einer Session-Kachel rechnet mit Kopf- und Fußzeile, die einer Shell-Kachel nur mit der Kopfzeile; Vorschau und Feld zeigen gleich viele Zeilen und Spalten.
- [ ] Die Leseansicht hat dieselbe Fußzeile, ohne Subagents (die stehen dort in eigener Zeile).
- [ ] In schmalen Feldern fallen Angaben in fester Reihenfolge weg; Status als Wort, Zustand des Worktrees und Ticket bleiben.
- [ ] Minimap ändert weder die Statuszeile noch die Konfiguration von Claude Code.

## Comments

- 2026-12-18: Clickdummy unter [prototype/fusszeile/](../prototype/fusszeile/README.md), `npm run clickdummy -- sessions/fusszeile`.
- 2026-12-18: Runde 2: zwei Zeilen als Vorgabe, je Feld gemerkt; Aufwand und Board in die Titelzeile des Fensters; Limits nach Recherche in kosten/11 (Entscheidungen 7–9 der Spezifikation).
- 2026-12-18: Geteilt: 65 baut einzeilige Kopfzeilen und die erste Zeile der Fußzeile (was Minimap weiß); gespiegelte Zahlen, Einklappen und Aufwand/Board in der Titelzeile gehen nach 66. Die Herkunft bleibt in der Fußzeile (im Clickdummy fehlte sie, entschieden war das nicht). Alle Kopfzeilen einzeilig: Entscheidung 10.
