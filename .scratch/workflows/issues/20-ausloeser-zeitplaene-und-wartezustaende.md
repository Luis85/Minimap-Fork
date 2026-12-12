---
stage: build
---

# 20: Auslöser, Zeitpläne und Wartezustände

**What to build:** Manuelle, Ticket-, Feature-, Datei-, Git-, Zeit- und Abschlussereignisse sind getrennt konfigurierbar. Nur lokal aktivierte veröffentlichte Fassungen starten automatisch.

**Type:** task

**Blocked by:** 14, 16

**Status:** ready-for-agent

[Entscheidungen](../spec.md) · Q43–45, Q70–72, Q79 · [Lieferplan](../specs/umsetzung.md) · [Freigegebener Entwurf](../prototype/workflows/clickdummy.html)

## Abnahmekriterien

- [ ] Manuelle, Ticket-, Feature-, Datei-, Git-, Zeit- und Abschlussereignisse sind getrennt konfigurierbar. Nur lokal aktivierte veröffentlichte Fassungen starten automatisch.
- [ ] Persönliche und zugewiesene Ausführung prüfen Zuständigkeit. Verpasste Termine bieten vier Strategien und zeigen vor dem Nachholen die betroffenen Termine.
- [ ] Duplikate und rekursive Ereignisse werden abgefangen. Dauerhaftes Warten belegt keine Session. Relevante externe Änderungen pausieren die Aktivierung.
- [ ] Automatisierte Tests belegen den Erfolgsfall und mindestens einen Fehler- oder Grenzfall der beschriebenen Funktion.

## Comments

12.12.2026 · bc8d7ca3e, 0ebb24cc4, 9edeea0bf, 8165fe7f6, af890e306 · gebaut in Welle 7, Prüfung am Ende.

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
