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
