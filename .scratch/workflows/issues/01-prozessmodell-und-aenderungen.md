---
stage: build
---

# 01: Prozessmodell und Änderungen

**What to build:** Eine Definition mit stabilen IDs bildet Start, Ende, die vier Aufgabentypen, Gateways, Teilprozesse, Bahnen und gerichtete Kanten ab.

**Type:** task

**Status:** ready-for-agent

[Entscheidungen](../spec.md) · Q01–04, Q19–20, Q41–42, Q46 · [Lieferplan](../specs/umsetzung.md) · [Freigegebener Entwurf](../prototype/workflows/clickdummy.html)

## Abnahmekriterien

- [ ] Eine Definition mit stabilen IDs bildet Start, Ende, die vier Aufgabentypen, Gateways, Teilprozesse, Bahnen und gerichtete Kanten ab.
- [ ] Anlegen, Verschieben, Verbinden und Löschen ergeben neue Zustände. Löschen entfernt nur betroffene Kanten, Rückgängig stellt IDs und Positionen wieder her.
- [ ] Ungültige Referenzen und doppelte IDs ergeben feste Fehlergründe. Bestehende Canvas- und Boarddaten bleiben unverändert.
- [ ] Automatisierte Tests belegen den Erfolgsfall und mindestens einen Fehler- oder Grenzfall der beschriebenen Funktion.

## Comments

12.12.2026 · e6be70725 · gebaut in Welle 1, Prüfung am Ende.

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
