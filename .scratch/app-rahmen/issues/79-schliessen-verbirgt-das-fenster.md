---
stage: build
---
# 79: Schließen verbirgt das Fenster

**What to build:** Der Knopf zum Schließen verbirgt jedes Fenster für sich, statt es zu zerstören; Shells, Terminals und Wächter laufen weiter, und „Beenden“ aus Tray, App-Menü und Cmd+Q geht durch denselben Ablauf mit den Fragen von heute.

**Type:** task

**Blocked by:** 78

**Status:** ready-for-agent

Plan: [ADR 0025](../../../docs/adr/0025-schliessen-legt-das-fenster-in-den-tray.md).

## Abnahmekriterien

- [ ] Schließen verbirgt das Fenster; „Zeigen“ im Tray (und unter macOS das Dock) zeigt es mit unverändertem Inhalt, die Shell darin läuft noch (E2E).
- [ ] Die Frage nach laufenden Shells kommt beim Beenden, nicht beim Verbergen; Beenden aus Tray, App-Menü und Cmd+Q ist ein Weg (`createQuit`), ADR 0018 gilt.
- [ ] Ein verborgenes Fenster zählt für Autopilot und Inbox als offener Ordner (Test).
- [ ] Beim ersten Verbergen einmal ein ruhiger Hinweis in der App nach ADR 0025 (kein Systemhinweis, kein Ton, mit Tastatur zu schließen, Texte de und en), gemerkt in den Einstellungen.
- [ ] Gemessen und unter Comments notiert: Speicher und Rechenzeit eines verborgenen Fensters mit zwei Terminals.

## Comments

Risiko: Wege, die heute am Zerstören hängen (`window-all-closed`, `quitsWhenAllClosed`, gemerkter Fensterzustand in `window-state-store.ts`, Rückfrage bei Absturz in `page-health.ts`).

2026-12-16: Entscheidung des Nutzers (aus app-rahmen/78): Steht kein „Zeigen“ eines Ordners im Menü des Trays, erscheint dort „Minimap öffnen“ (zeigt das zuletzt benutzte Fenster), damit unter Linux ohne ankommenden Linksklick das verborgene Fenster erreichbar bleibt. Gehört zu diesem Ticket.

2026-12-16: Gebaut in Welle 2, Prüfung am Ende (Commits 044c4998b, ad25b1cf9, ef7ade551). check:fast nach dem Merge: ein Test des heutigen Stands der Einstellungen kannte `closeHintShown` nicht, in ef7ade551 behoben, der Test ist grün. E2E-Fall `tests/e2e/fake/72-schliessen-verbirgt.e2e.mjs` geschrieben, läuft am Ende; die E2E-Einstiege setzen `appTray: () => undefined`, Fall 72 startet mit `MINIMAP_E2E_TRAY=1`. Messung (Kriterium 5) steht aus. Auslegungen zur Abnahme: Der Hinweis beim ersten Verbergen erscheint im nächsten Fenster der App mit Fokus (Startseite: StartNotices mit `role="alert"`); auch die Startseite wird verborgen; Wechsel der Umgebung und „Schließen“ nach einem Absturz schließen weiter wirklich; ein Absturz in einem verborgenen Fenster holt es mit der Rückfrage nach vorn. Andockpunkt für 80 und 81: `closeBehavior` in `src/main/app/window-lifecycle.ts`. `npm run live` nutzt den echten Tray, Schließen verbirgt dort.
