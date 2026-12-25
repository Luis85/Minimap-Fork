# Lokale Prüfungen auf pr-369/stand

Geprüfter Stand: `e918549b2` (25. Dezember 2026). **Behebung:** offen

## TYPEN-1. P1 · Typprüfung des Hauptprozesses ist rot (geteilte-domaene/12 und E2E-Gerüst)

**Beleg:** `npm run check:fast -- origin/main`, Schritt „Typen: Hauptprozess und Skripte der Tests“, Exit 2, sechs Fehler in drei Dateien. Keine der drei gibt es auf `main`, die Fehler kommen also vom Umbau. Die Typprüfung ist das erste Tor der CI; so wird kein Paket `Entwurf grün`.

| Stelle | Fehler | Herkunft |
| --- | --- | --- |
| tests/unit/shared/pull-request-record.test.ts:1-4 | TS2307: vier Importe `@fixtures/pull-requests/….md?raw` ohne Typen | geteilte-domaene/12 (`118e194cd`) |
| tests/unit/scripts/pr-record-app.test.ts:22 | TS2352: Umwandlung von `ParsedRecord` in `ScriptRecord`, `meta` passt nicht | geteilte-domaene/12 (`118e194cd`) |
| tests/unit/scripts/e2e-logged-errors.test.ts:8 | TS7016: `tests/e2e/support/logged-errors.mjs` hat keine Typdatei | E2E-Gerüst (`a05c35a27`) |

**Vorschlag:** Typen nachliefern, wie es die übrigen Tests tun: die Fixtures auf dem Weg lesen, den andere Tests in `tests/unit/shared/` nutzen; `ScriptRecord` an den echten Rückgabetyp von `parseRecord` angleichen; `logged-errors.d.mts` neben das Modul legen, wie bei den Skripten unter `scripts/lib/`. Vitest prüft keine Typen, darum liefen die Tests trotzdem grün.
