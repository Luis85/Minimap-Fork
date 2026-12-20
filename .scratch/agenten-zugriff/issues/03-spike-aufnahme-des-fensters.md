# 03: Spike: Aufnahme des App-Fensters

**What to build:** Messen, was `webContents.capturePage()` des App-Fensters unter Windows, macOS und Linux liefert, und festhalten, wie ein Blick gebaut werden kann.

**Type:** research

**Status:** ready-for-human — braucht Rechner mit Windows, macOS und Linux

## Abnahmekriterien

- [ ] Gemessen und im Ticket festgehalten: Ob Gäste des Studios (`WebContentsView`) und Terminals (xterm) im Bild stehen, und falls nicht, wie sie dazugesetzt werden.
  - Prüfung: standard · Je System ein Bild mit Studio-Gast und Terminal · manual
- [ ] Gemessen: Verhalten bei minimiertem Fenster, Fenster im Tray (ADR 0025), verdecktem Fenster und HiDPI (Skalierung 150 %, Retina).
  - Prüfung: standard · Tabelle je Zustand und System · manual
- [ ] Gemessen: Dauer der Aufnahme mit Verkleinerung auf 1568 px und Kodierung als PNG und WebP, und die Größe in Byte und als Bild-Token für Claude und Codex.
  - Prüfung: standard · Median aus zehn Läufen unter 3 s · manual
- [ ] Empfehlung für E7 (Studio-Gäste im Blick) mit Begründung.
  - Prüfung: review · Empfehlung folgt aus den Messungen · manual

## Comments
