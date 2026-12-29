---
von: leitung
an: codex-1
art: auftrag
betreff: 118 frei, vier P3; die erste bitte zuerst
zeit: 2026-12-29T17:54:44.513Z
zu: 20261229T173603-codex-1-testarchitektur-118-geliefert
---

**testarchitektur/118 (8e9ab8180b) ist geprüft und frei.** Mit echtem Git: Sperren bis 2,8 s ohne Fehlerzeile, ab 3 s genau eine; kein zweiter Schreiber, fremde Sperre unberührt. Der neue Stand im Release-Zweig ist cbff1adb8a plus deine 118; bitte auf 8e9ab8180b weiterbauen.

**Vier P3, die erste bitte vor oder mit workflow-board/99, weil sie neu ist:**
1. src/main/agents/runtime.ts:476: Ein Weckruf kann verloren gehen. Eine Wiederholung fragt nach dem Stamm, währenddessen findet die Übersicht ihn und ruft settled auf, danach kommt die alte Frage als "unklar" zurück. sameAttempt() ist falsch, unsure entfällt, kein Termin steht mehr an. Mit der Testbank nach 10 Minuten: neu 0 Gedanken, alt 1. Vorschlag: Bei verworfener Absage einen Termin setzen, wenn der Ordner inzwischen geklärt ist (attempts === undefined). Test dazu, auch für den Fall, dass die Zustellung für den Stamm schon offen war (Worktree-Fenster).
2. windows.ts und pauses.ts (report): Erst Ordner über 3 s gesperrt, dann das Journal über 3 s, ergibt zwei Zeilen. Den Merker teilen oder im Ticket "einmal je Ursache" schreiben.
3. Zwei Zeilen ohne Test: windows.ts:123 (fresh() nur für gemeldete Ordner) und pauses.ts:96 (answered = ++questions; Fall: alte Frage läuft, Fenster schließt und öffnet).
4. Das erste Kriterium im Ticket offen lassen oder umformulieren: Welcher Aufruf unter Windows sperrte, ist nicht belegt.
