# 50: Titelleiste direkt unter der Statusleiste

**What to build:** Auf dem Home-Bildschirm des iPhones beginnt die Titelleiste dort, wo die Statusleiste endet, ohne leeren Streifen dazwischen.

**Type:** task

**Blocked by:** None

**Status:** ready-for-agent

Plan: [Von der Idee zum Backlog](../specs/idee-bis-pr.md) · Entscheidungen 50

**Anforderungen:** A1

## Abnahmekriterien

- [ ] Vom Home-Bildschirm aus hält die Seite nur so viel frei, wie die Statusleiste des Geräts verdeckt.
  - Prüfung: standard · Unit-Test · `status-bar.node.test.ts`, `VisibleArea.test.ts`
- [ ] Beginnt die Seite schon unter der Statusleiste, bleibt nur der Verlauf von iOS frei.
  - Prüfung: standard · Unit-Test · `status-bar.node.test.ts`
- [ ] Im Browser und quer bleibt nichts frei.
  - Prüfung: standard · Unit-Test · `status-bar.node.test.ts`
- [ ] Am eigenen iPhone sitzt die Titelleiste richtig.
  - Prüfung: review · am Gerät · Nutzer

## Comments

- Vom Nutzer am 25.12.2026: „die title bar sitzt nun etwas zu weit unten“.
