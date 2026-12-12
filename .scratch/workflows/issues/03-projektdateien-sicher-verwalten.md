---
stage: build
---

# 03: Projektdateien sicher verwalten

**What to build:** Der Hauptprozess listet und liest ausschließlich zugehörige .bpmn-Dateien unter .minimap/workflows im gewählten Projekt über den Dateiport.

**Type:** task

**Status:** ready-for-agent

[Entscheidungen](../spec.md) · Q01, Q05, Q17, Q61, Q71 · [Lieferplan](../specs/umsetzung.md) · [Freigegebener Entwurf](../prototype/workflows/clickdummy.html)

## Abnahmekriterien

- [ ] Der Hauptprozess listet und liest ausschließlich zugehörige .bpmn-Dateien unter .minimap/workflows im gewählten Projekt über den Dateiport.
- [ ] Anlegen, Umbenennen und Speichern erkennen Namenskollisionen, externe Änderungen und fehlende Rechte ohne stilles Überschreiben.
- [ ] Tests mit dem Datei-Fake schließen Pfadausbruch, unzulässige Verweise und Schreiben allein durch Öffnen aus.
- [ ] Automatisierte Tests belegen den Erfolgsfall und mindestens einen Fehler- oder Grenzfall der beschriebenen Funktion.

## Comments

12.12.2026 · 2943a27ec · gebaut in Welle 1, Prüfung am Ende.

12.12.2026 · Erster gemeinsamer Lauf `npm run check` fehlgeschlagen (3f31b3abb). Der Ergebnistyp und die IPC-Registrierung sind in 1a34cf122 und e072c6e13 korrigiert. Die beiden Zeitüberschreitungen in der Inbox ließen sich einzeln nicht reproduzieren (21 von 21 Tests bestanden).

```text
FAIL |node| tests/unit/main/ipc/routes/coverage.test.ts
TypeError: Cannot read properties of undefined (reading 'withBackgroundLease')
FAIL |lint| tests/lint/ergebnisformen.test.ts
AssertionError: Neuer Abweichler: dem Muster folgen. Umgebauter: aus OLD_FORMS streichen.: expected [ 'AssistantResult', …(20) ] to deeply equal [ 'CanvasSaveResult', …(19) ]
FAIL |node| tests/unit/main/agent-inbox/delivery-crash.test.ts (after-queued, torn-completed)
AssertionError: expected '' to contain 'Persistenzgrenze erreicht'
Test Files  3 failed | 804 passed (807)
Tests  3 failed | 9253 passed | 36 skipped (9292)
```
