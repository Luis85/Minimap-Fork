# 93: Nachtlauf rot: native-chat.web.mjs › Native Session mit Tastatur · de

**What to build:** Im Nachtlauf (Flake-Lauf, macOS) scheitert native-chat.web.mjs › Native Session mit Tastatur · de: Error: expect(locator).toBeVisible() failed

**Type:** bug

**Status:** needs-triage

## Was passiert

Im Nachtlauf (Flake-Lauf, macOS) scheitert native-chat.web.mjs › Native Session mit Tastatur · de: Error: expect(locator).toBeVisible() failed

## Abnahmekriterien

- [ ] Die Ursache ist benannt (Test, Treiber oder App) und unter `## Comments` beschrieben.
- [ ] Ein Test stellt den Fehler nach und besteht nach der Behebung.
- [ ] Der nächste Nachtlauf ist für diesen Fall grün.

## Comments

- 2026-12-20: aus dem GitHub-Issue [#283](https://github.com/MichaelKayos/Minimap/issues/283) übernommen (`npm run nachtlauf:tickets`).
- 2026-12-20, macOS, Gruppe web, wackelt (1 von 5), Projekt chromium, [Lauf 50599901219, Versuch 1](https://github.com/MichaelKayos/Minimap/actions/runs/50599901219): Error: expect(locator).toBeVisible() failed
