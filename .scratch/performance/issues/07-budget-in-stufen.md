# 07: Budget des Einstiegs in Stufen führen

**What to build:** Der Wert in `scripts/quality/entry-budget.json` ist immer ein Vielfaches von 25.000. Wer die Grenze überschreitet, bekommt die nächste passende Stufe genannt und trägt genau sie ein.

**Type:** task

**Status:** needs-triage

Plan: [Einstieg der Oberfläche verkleinern](../specs/einstieg-verkleinern.md) · Entscheidungen 2

**Anforderungen:** A4

## Entwurf

- `scripts/lib/entry-budget.mjs`: Stufe berechnen, Meldung um den neuen Wert ergänzen, einen Wert neben einer Stufe als Verstoß melden.
- Der heutige Wert 903.000 wird 925.000. Ticket 12 senkt ihn wieder.
- Der Vorrang bei Konflikten steht in der Meldung: Es gilt der höhere Wert, dann neu messen.

## Abnahmekriterien

- [ ] Über der Grenze nennt `npm run budget` den Wert, der einzutragen ist, und dieser reicht für die gemessene Größe
  - Prüfung: standard · Test mit Größen knapp über und weit über der Grenze · `tests/unit/scripts/entry-budget.test.ts`
- [ ] Ein Wert, der kein Vielfaches von 25.000 ist, lässt `npm run budget` scheitern
  - Prüfung: standard · Test · `tests/unit/scripts/entry-budget.test.ts`
- [ ] Zwei verschiedene Messwerte innerhalb derselben Stufe führen zum selben Eintrag
  - Prüfung: standard · Test · `tests/unit/scripts/entry-budget.test.ts`

## Comments
