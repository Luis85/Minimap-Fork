---
title: "Einzeilige Kopfzeile und Fußzeile eines Feldes"
description: "Die Kopfzeile eines Session-Feldes wird einzeilig; die Angaben der Session wandern in eine Fußzeile unter dem Terminal, aufgebaut wie die Statuszeile von Claude Code."
---

# Einzeilige Kopfzeile und Fußzeile eines Feldes

Ticket: [65](../issues/65-kopfzeile-einzeilig-fusszeile.md). Clickdummy: [prototype/fusszeile/](../prototype/fusszeile/README.md).

## Entscheidungen

1. **Kopfzeile in einer Zeile** (2026-12-18): Zeichen, Titel, Status als Wort mit Punkt, rechts Raster-Popup, Vergrößern, ⋯ und ✕. Alles Übrige verlässt die Kopfzeile.
2. **Fußzeile unter dem Terminal** (2026-12-18): Sie zeigt die Angaben der Session wie eine Statuszeile, in Mono, mit `│` als Trenner.
3. **Was die Fußzeile zeigt** (2026-12-18): was Minimap weiß (Anbieter, Model, Worktree mit Zustand und Commits voraus, Subagents, verknüpftes Ticket, Zahl zur Prüfung im Board) und gespiegelt Kontext mit Tokens, Kosten sowie Session- und Wochen-Limit.
4. **Ergänzen und spiegeln** (2026-12-18): Die Fußzeile ergänzt die Statuszeile von Claude Code im Terminal und spiegelt deren Zahlen. Minimap ändert weder die Statuszeile noch die Konfiguration von Claude Code.
5. **Keine Quelle, keine Angabe:** Fehlt eine Zahl (heute: Kontext, Tokens, Kosten, Limits), fällt ihre Angabe weg, ohne „–“. Kontext und Kosten kommen mit `kosten/02` und `kosten/03`; für die Limits gibt es ohne Hooks noch keine Quelle (offen, siehe Ticket 65).
6. **Balken neutral:** Farbe bleibt Status (DESIGN.md). Ein Limit ab 90 % zeigt ⚠, kräftigeren Balken und fette Zahl, keine Statusfarbe.

## Offen

- Zwei Zeilen oder eine Zeile als Vorgabe; ob die Wahl je Feld gemerkt wird.
- Ob Board-Zahl und Aufwand in eine Fußzeile je Session gehören oder in die Kopfzeile des Fensters.
- Quelle der Limits ohne Hooks und ohne Eingriff in Claude Code.
