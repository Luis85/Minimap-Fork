---
stage: build
---

# 04: Übersicht öffnen

**What to build:** `?` außerhalb von Eingaben, Cmd+/ (macOS) bzw. F1 (Windows, Linux) überall (auch aus dem Terminal) und der Menüeintrag Hilfe → Tastenkürzel öffnen den Dialog aus 03, mit den Grenzen aus der Spec.

**Type:** task

**Blocked by:** 03

**Status:** ready-for-agent

## Abnahmekriterien

- [x] Vor dem Bau geprüft und unter `## Comments` festgehalten, ob Claude Code Ctrl+/ (Windows, Linux) oder Cmd+/ (macOS) selbst nutzt; wenn ja, ein freies Kürzel gewählt und in Spec und Doku eingetragen.
- [ ] Das Kürzel ist ein Befehl im Register mit stabiler Kennung und steht im Menü Hilfe als „Tastenkürzel“ / „Keyboard shortcuts“; es greift in jedem Fenster, auch aus dem Terminal (das Fenster fängt es vor `claude` ab), und schließt die offene Übersicht wieder.
- [ ] `?` öffnet die Übersicht nur, wenn der Fokus nicht in einem Textfeld, Editor oder Terminal liegt; dort kommt `?` als Zeichen an, im Terminal bei `claude`.
- [ ] Ist ein anderer Dialog, ein Popup oder ein Kontextmenü offen, öffnen weder `?` noch das Kürzel die Übersicht; ist die Übersicht offen, geht `?` in ihren Filter.
- [ ] Im Fenster der Startseite öffnet die Übersicht mit den dort geltenden Kürzeln.
- [ ] Die Übersicht selbst zeigt `?` und das Kürzel unter „Allgemein“.
- [ ] Unit-Tests für die Regel „wann `?` greift“; ein E2E-Test öffnet die Übersicht mit `?`, mit dem Kürzel aus dem Terminal und über das Menü, und prüft, dass `?` in einem Eingabefeld getippt wird.
- [ ] `docs/user-flows.md`: Tabelle „Tastenkürzel“ um `?` und das Kürzel ergänzt und berichtigt (Ctrl+Shift+T Neues Terminal, Zoom).
- [ ] `npm run check` und `npm run quality:change` laufen durch.

## Comments

- Entscheidungen: `spec.md`, „Öffnen“, „Grenzen“. Verhalten zum Ausprobieren im Clickdummy (`prototype/uebersicht/clickdummy.html`: ins Raster, ins Filterfeld, ins Terminal klicken und `?` drücken).
- 14.12.2026: Claude Code bindet Cmd+/ und Ctrl+/ nicht, aber Ctrl+_ an „Rückgängig“ (code.claude.com/docs/en/keybindings); Terminals senden für Ctrl+/ meist dasselbe Zeichen. Der Nutzer hat entschieden: Cmd+/ unter macOS, F1 unter Windows und Linux (Spec, „Öffnen“). Ticket 02 führt `?` und `{ darwin: 'Command+/', other: 'F1' }` schon als Katalog-Eintrag `key-overview`; dieses Ticket ersetzt das Kürzel mit Modifier durch den Register-Befehl.
- Gebaut in Welle 3 (9f439b3e3, f170b6239, e403d17de, 154c8b23c, 84f8aab72, bc72714e2), Prüfung am Ende. `check:fast` grün, E2E `71-tastenkuerzel` 4/4. Zusatz: Cmd+/ ist unter macOS im Markdown-Editor nicht mehr „Kommentar umschalten“ (CodeMirror hätte das Kürzel geschluckt); unter Windows/Linux bleibt Strg+/ dafür. Nicht geprüft: Cmd+/ auf deutscher Mac-Tastatur (Umschalt+7), F1 als echte Taste unter Windows/Linux (nur Unit-Test).
