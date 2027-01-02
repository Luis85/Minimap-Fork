# 117: In langen Dokumenten fehlen Überschriften in den Vorschlägen

**What to build:** Tippt der Nutzer im Markdown-Editor `[](#`, stehen alle Überschriften des Entwurfs zur Wahl, auch in einem langen Dokument.

**Type:** bug

**Status:** ready-for-agent

## Befund

CI-Lauf 52512332522 im Fork, „Unit-Tests (Linux, 3/4)“: `MarkdownEditor.suggestions.test.ts` fand von zwei Überschriften nur die erste, örtlich war der Test grün. Er wackelt nicht grundlos: Der Editor liest einen Text in Stücken und unter Last langsamer. Die Vorschläge nahmen den Baum, wie er gerade war. In einem langen Dokument fehlten dem Nutzer so die Überschriften weiter unten, auch ohne Last.

## Abnahmekriterien

- [x] Die Vorschläge lesen den Entwurf bis zum Ende nach, höchstens 200 ms; danach gilt, was gelesen ist.
  Beleg: `src/renderer/src/preview/markdown-suggestions.ts`, `localTitles`
- [x] Ein Test mit langem Dokument zeigt den Fehler ohne die Änderung.
  Beleg: `tests/unit/renderer/src/preview/markdown-suggestions.node.test.ts`
- [ ] Die volle CI ist unter Linux und Windows grün.

## Comments

- 2026-12-29, Delivery Manager: behoben. Offen ist nur die volle CI auf dem gemeinsamen Stand.
