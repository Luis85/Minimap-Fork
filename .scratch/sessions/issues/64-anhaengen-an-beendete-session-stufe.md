# 64: Anhängen an eine eben beendete Session ist kein Fehler

**What to build:** `checkBackgroundAttach` (`src/main/ipc/routes/terminal.ts:117`) protokolliert eine behandelte Ablehnung („Keine kurze ID“) als `error`, wenn eine Session zwischen Abfrage und Anhängen endet.

**Type:** task

**Status:** needs-triage

Gefunden mit [testing/114](../../testing/issues/114-unerwartete-main-fehler-lassen-journey-scheitern.md): In der E2E war es ein Artefakt des Gerüsts (behoben), in der App ist es ein Wettlauf, den die Oberfläche schon behandelt. Zu entscheiden: Stufe `warn` oder `info`.

## Abnahmekriterien

- [ ] Entschieden und umgesetzt: Stufe der Meldung; ein Unit-Test prüft sie.
  - Prüfung: standard · manual

## Comments
