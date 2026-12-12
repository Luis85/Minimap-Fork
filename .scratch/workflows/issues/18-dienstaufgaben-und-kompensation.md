---
stage: build
---

# 18: Dienstaufgaben und Kompensation

**What to build:** Typisierte lokale Aktionen für Shell, Skript, Datei, Ticket, Nachricht und Teilworkflow beachten Rechte, Arbeitsordner, Zeitlimit und Ausgabeprüfung.

**Type:** task

**Blocked by:** 12, 14

**Status:** ready-for-agent

[Entscheidungen](../spec.md) · Q11, Q34–36, Q44–45, Q54–55 · [Lieferplan](../specs/umsetzung.md) · [Freigegebener Entwurf](../prototype/workflows/clickdummy.html)

## Abnahmekriterien

- [ ] Typisierte lokale Aktionen für Shell, Skript, Datei, Ticket, Nachricht und Teilworkflow beachten Rechte, Arbeitsordner, Zeitlimit und Ausgabeprüfung.
- [ ] Fehlerpfade unterscheiden sichere Wiederholung und unklare Wirkung. Kompensation ist konfiguriert, protokolliert und bei möglichen Verlusten separat bestätigt.
- [ ] Einzeltests zeigen Eingaben und Ergebnisse. Vorschau allein führt keine externe Aktion aus.
- [ ] Automatisierte Tests belegen den Erfolgsfall und mindestens einen Fehler- oder Grenzfall der beschriebenen Funktion.

## Comments

12.12.2026 · 08be75db3 · gebaut in Welle 6, Prüfung am Ende.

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
