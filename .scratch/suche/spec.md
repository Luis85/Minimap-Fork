---
title: "Suche"
description: "Eine Suche für die ganze App: Sessions, Tickets, Dateien, Aktionen, Chats und Text in einem Overlay, geöffnet mit Mod+K oder der Lupe."
epic: "user-interface"
---

# Suche

## Ziel

Bisher hat jede Stelle ihre eigene Suche: ein Feld im Session-Baum, eins in den Worktrees, die Dateisuche hinter Strg+P, Filter auf Board, Backlog und Inbox. Wer etwas sucht, muss zuerst wissen, wo es steht. Die Suche ersetzt die Felder der Seitenleiste durch ein Overlay für die ganze App: ein Kürzel, eine Lupe in der Titelzeile, Treffer aus allen Bereichen, und dazu Befehle wie „Neue Session“.

## Pläne

- [Einheitliche App-Suche](specs/app-suche.md): Entscheidungen der Grilling-Session vom 2026-12-12 (Q1–Q34).

## Ausgangslage

Stand auf `main` nach PR 20 (`324d9e2c`):

- Suchfelder in der Seitenleiste: Reiter „Work“ (Session-Baum, Strg+F, Teilstring über Titel, Ticket, Feature, Shell) und „Worktrees“ (Pfad, Branch). Der Reiter „Files“ hat nur einen Knopf zur Dateisuche.
- Dateisuche `FileSearch.vue` (Strg+P): unscharf über Dateinamen, im Worker, ohne Inhalte.
- Filter auf Seiten: Workflow-Board (`/`), Feature Backlog (Strg+F), Inbox.
- Kein Index und keine Inhaltssuche im Hauptprozess.
- Befehlsregister `src/shared/commands.ts` mit Titeln und Kürzeln ([app-rahmen/49](../app-rahmen/issues/49-befehle-und-tasten-aus-dem-register.md)).

Geschlossene Tickets, auf denen die Suche aufbaut, bleiben in ihren Bereichen: [app-rahmen/11](../app-rahmen/issues/11-oberflaeche-dateien.md) (Explorer, Suche), [app-rahmen/17](../app-rahmen/issues/17-mit-der-tastatur-durch-die-app.md) (Reihenfolge der Dateisuche), [sessions/42](../sessions/issues/42-session-baum-in-der-seitenleiste.md) (Suchfeld im Session-Baum, in der Prüfspalte).

## Tickets

[issues/](issues/)
