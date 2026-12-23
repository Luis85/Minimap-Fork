# 97: Test der Übergabe besteht nicht immer

**What to build:** Der Test „trennt eine Absatzfrage vom zitierten Markdown und zeigt den Pfad und die Zeilen“ in `tests/unit/renderer/src/components/preview/ReviewHandoff.test.ts` besteht immer oder scheitert aus einem echten Grund.

**Type:** bug

**Status:** needs-triage

Plan: [Teststufen](../specs/teststufen.md)

**Anforderungen:** A6, A9

Lauf 51349514846 auf `main` (`4cab527bf`), Job „Unit-Tests (Linux, 1/3)“: `expected 'Warum?' to contain '~~~~\nPlan.md\nZeilen 1–2'`. Derselbe Dateistand war im Pull Request grün. Die Ursache ist nicht untersucht.

## Abnahmekriterien

- [ ] Die Ursache steht im Ticket: Test oder Oberfläche
  - Prüfung: review · benannte Stelle im Code · manual
- [ ] Der Test besteht 50-mal hintereinander, auch unter Last
  - Prüfung: standard · 50 von 50 · manual
- [ ] Liegt der Fehler in der Oberfläche, geht die Absatzfrage nie ohne Zitat hinaus
  - Prüfung: standard · Test zeigt den Fall vorher rot · manual

## Comments
