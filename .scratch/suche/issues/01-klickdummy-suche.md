# 01: Klickdummy Suche

**What to build:** Ein klickbarer Clickdummy (Skill `ui-clickdummy`) der Suche im echten Stil der App: Lupe in der Titelzeile, Overlay mit Gruppen und Filter-Reitern, alle Zustände aus der Spezifikation, zum Abnehmen vor der Umsetzung.

**Type:** prototype

**Status:** resolved

Plan: [App-Suche](../specs/app-suche.md), Q1–Q7, Q12, Q19–Q27.

## Abnahmekriterien

- [x] Clickdummy unter `.scratch/suche/prototype/suche/` mit echten Daten dieses Repos (Sessions, Tickets, Dateien, Befehle aus dem Register).
- [x] Lupe in der Titelzeile vor dem Knopf der rechten Seitenleiste; Mod+K, Mod+P und Mod+F öffnen mit „Alle“, „Dateien“ bzw. „Sessions“.
- [x] Leerer Zustand (Schnellaktionen, zuletzt verwendet), Treffer unter „Alle“ in fester Gruppenreihenfolge, jeder Filter-Reiter, Präfixe `>` und `#`, Reiter „Text“ mit Fundstellen, keine Treffer, Startseite ohne Ordner.
- [x] Tastatur: ↑/↓, Enter, Mod+Enter, Strg+Tab, Esc.
- [x] Keine erklärenden Hinweissätze oder Tooltips.
- [x] Der Nutzer hat den Dummy durchgeklickt; seine Entscheidungen stehen in der Spezifikation.

## Comments
- 2026-12-12, Runde 1: [Clickdummy](../prototype/suche/clickdummy.html), [README](../prototype/suche/README.md) mit Hash-Links. Echte Features, Tickets und Dateien dieses Repos, Befehle aus dem Register; Sessions, Chats, Worktrees erfunden. Im Browser durchgeklickt (1280 und 700 px): Lupe, Strg+K, Strg+P, Gruppen unter „Alle“, Präfixe `#42` und `>`, Reiter „Text“ mit Sprung an die Zeile, Startseite. Nicht geklickt: Strg+Tab (fängt der Browser ab, im Dummy Alt+→/←). Wartet auf die Abnahme durch Luis.
- 2026-12-12: Vom Nutzer ohne Änderungen abgenommen. Vorlage für 02–08.
