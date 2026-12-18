# 58: Doppelte Frontmatter-Schlüssel und leere Statuszeile werden falsch gelesen

**What to build:** `removeField` entfernt bei doppeltem Frontmatter-Schlüssel nur den ersten; eine leere Trackerzeile `**Status:**` liest `legacyField` als `"**"` (Ausdruck `[^\n]+`), beides in `src/shared/workflow/markdown.ts`.

**Type:** bug

**Status:** needs-triage

## Was passiert

`removeField` entfernt bei doppeltem Frontmatter-Schlüssel nur den ersten; eine leere Trackerzeile `**Status:**` liest `legacyField` als `"**"` (Ausdruck `[^\n]+`), beides in `src/shared/workflow/markdown.ts`.

## Was passieren sollte

Ein entfernter Schlüssel ist ganz weg; eine leere Statuszeile gilt als nicht gesetzt.

Nicht aus der Fehlerregel, sondern gefunden von den Property-Tests aus [testing/115](../../testing/issues/115-property-based-tests-fuer-leser.md), dort noch ausgenommen.

## Abnahmekriterien

- [ ] Ein Test stellt den Fehler nach und ist nach dem Fix grün.
  - Prüfung: standard · manual

## Comments
