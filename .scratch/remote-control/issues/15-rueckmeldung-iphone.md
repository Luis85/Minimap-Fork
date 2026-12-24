---
stage: build
---

# 15: Rückmeldung vom iPhone: Chat statt Formular, kurzer Code, Safari

**What to build:** Eine neue Session beginnt auf dem Handy direkt im Chat, die Reiter stehen oben, und ein iPhone koppelt mit kurzem Code oder QR-Code im richtigen Browser.

**Type:** task

**Blocked by:** 03, 10

**Status:** ready-for-agent

Plan: [Ausbau](../specs/ausbau.md) · Entscheidungen 12, 13, 14, 15

**Anforderungen:** A3

## Abnahmekriterien

- [ ] „Neue Session“ zeigt auf dem Handy nur den neuen Chat mit dem Eingabefeld unten, nicht neben der Liste.
  - Prüfung: standard · Komponententest und Bild bei 320 und 390 px · studio
- [ ] Die Reiter stehen oben und bleiben im geöffneten Chat erreichbar.
  - Prüfung: standard · Bild bei 390 px · studio
- [ ] Der Zugangscode hat sechs Ziffern, gilt einmal und endet nach fünf falschen Eingaben.
  - Prüfung: critical · Test der Kopplung · manual
- [ ] Auf dem iPhone verbraucht das Öffnen des QR-Codes den Code nicht; „In Safari öffnen“ meldet in Safari an.
  - Prüfung: standard · Test und ein echtes iPhone · manual

## Comments

- „In Safari öffnen“ nutzt das Schema `x-safari-https`. Apple dokumentiert es nicht; Berichte nennen iOS 17 und 18, zu iOS 26 fehlt ein Beleg. Darum gibt es „Hier verbinden“ und den Code zum Abtippen.
- Ursache des schmalen Formulars: `PhoneApp.vue` verdeckte die Liste nur bei geöffneter Session oder Pull Request, nicht bei „Neue Session“. Test in `NewSession.test.ts`.
