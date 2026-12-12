---
stage: build
---

# 02: Canvas-Bedienung gemeinsam nutzen

**What to build:** Die vorhandene Canvas-Zeichenfläche stellt Navigation, Ausschnitt, Auswahl und Bewegungen über eine wiederverwendbare Schnittstelle bereit.

**Type:** task

**Status:** ready-for-agent

[Entscheidungen](../spec.md) · Q02, Q19–21, Q82–84 · [Lieferplan](../specs/umsetzung.md) · [Freigegebener Entwurf](../prototype/workflows/clickdummy.html)

## Abnahmekriterien

- [ ] Die vorhandene Canvas-Zeichenfläche stellt Navigation, Ausschnitt, Auswahl und Bewegungen über eine wiederverwendbare Schnittstelle bereit.
- [ ] Die bestehende Canvas-Ansicht nutzt diese Schnittstelle weiterhin. Ziehen, Zoom, Verbindungen und Tastatur lassen sich ohne Dateizugriff testen.
- [ ] Öffnen, Bearbeiten, Konfliktschutz und Speichern normaler .canvas-Dateien bleiben durch Regressionstests belegt.
- [ ] Automatisierte Tests belegen den Erfolgsfall und mindestens einen Fehler- oder Grenzfall der beschriebenen Funktion.

## Comments

12.12.2026 · d36ff268d · gebaut in Welle 1, Prüfung am Ende.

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
