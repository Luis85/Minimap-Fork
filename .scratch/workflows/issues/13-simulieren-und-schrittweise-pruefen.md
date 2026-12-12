---
stage: build
---

# 13: Simulieren und schrittweise prüfen

**What to build:** Die Simulation verwendet die Ablaufsteuerung mit Testdaten. Kein Test startet echte Sessions, Befehle oder Projektänderungen.

**Type:** task

**Blocked by:** 09, 10, 11

**Status:** ready-for-agent

[Entscheidungen](../spec.md) · Q6, Q14, Q23, Q36, Q52, Q83, Q87, Q89 · [Lieferplan](../specs/umsetzung.md) · [Freigegebener Entwurf](../prototype/workflows/clickdummy.html)

## Abnahmekriterien

- [ ] Die Simulation verwendet die Ablaufsteuerung mit Testdaten. Kein Test startet echte Sessions, Befehle oder Projektänderungen.
- [ ] Die neun freigegebenen Szenarien einschließlich Überarbeitung, Parallelität und Wiederherstellung sind reproduzierbar. Tempo, Haltepunkte, Einzelschritte, Teilprozesse und Variablen funktionieren.
- [ ] Die Referenzstrecke vom leeren Modell bis zur simulierten Revision läuft als E2E-Test. Auswahl und Ausschnitt bleiben beim Moduswechsel erhalten.
- [ ] Automatisierte Tests belegen den Erfolgsfall und mindestens einen Fehler- oder Grenzfall der beschriebenen Funktion.

## Comments

12.12.2026 · 813f03cb7 · gebaut in Welle 5, Prüfung am Ende.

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
