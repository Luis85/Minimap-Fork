# 251: Clickdummy-Werkbank: statischer Build als eine HTML-Datei

**What to build:** `npm run clickdummy:build -- <bereich>/<thema>` baut den Clickdummy in eine einzige HTML-Datei, die sich ohne Server über `file:///` öffnen lässt.

Plan: [Clickdummy-Werkbank](../specs/clickdummy-werkbank.md). Entscheidungen 2, 8, 10.

**Type:** task

**Blocked by:** 249

**Status:** needs-triage

## Abnahmekriterien

- [ ] Der Build schreibt `.scratch/<bereich>/prototype/<thema>/dist/clickdummy.html` mit Skripten, Stilen, Schriften und Bildern darin. `dist/` ist in `.gitignore`.
- [ ] Die Datei öffnet über `file:///…#<zustand>` in Chromium und WebKit ohne Fehler in der Konsole. Ein Test unter `tests/web/` prüft das am Beispiel aus technik/249.
- [ ] `impeccable shot "file:///…/clickdummy.html#<zustand>"` liefert ein Bild der Seite.
- [ ] Eine neue Abhängigkeit kommt nur dazu, wenn ein eigenes kleines Vite-Plugin nicht reicht. Die Begründung steht im Ticket.
- [ ] Die CI baut das Beispiel (später den Pilot) statisch; ein Bruch der Werkbank lässt sie scheitern.
- [ ] `npm run check` grün.

## Comments
