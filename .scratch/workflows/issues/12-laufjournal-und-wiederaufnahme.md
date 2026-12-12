---
stage: build
---

# 12: Laufjournal und Wiederaufnahme

**What to build:** Ein lokales Journal speichert pro Lauf Definitionsstand, Schritte, Entscheidungen, Eingriffe und Prüfpunkte vor Wirkungen und nach Abschluss ohne Geheimnisse.

**Type:** task

**Blocked by:** 03, 07, 09

**Status:** ready-for-agent

[Entscheidungen](../spec.md) · Q07, Q15, Q25, Q51, Q53, Q57, Q77–78 · [Lieferplan](../specs/umsetzung.md) · [Freigegebener Entwurf](../prototype/workflows/clickdummy.html)

## Abnahmekriterien

- [ ] Ein lokales Journal speichert pro Lauf Definitionsstand, Schritte, Entscheidungen, Eingriffe und Prüfpunkte vor Wirkungen und nach Abschluss ohne Geheimnisse.
- [ ] Nach Neustart werden laufende und ungeklärte Wirkungen abgeglichen. Ein unsicherer Start wird nie automatisch wiederholt.
- [ ] Pause, Stopp, Abbruch, erneuter Versuch, Neustart und Abzweigung haben getrennte Übergänge. Neue Läufe erhalten eigene IDs.
- [ ] Automatisierte Tests belegen den Erfolgsfall und mindestens einen Fehler- oder Grenzfall der beschriebenen Funktion.

## Comments

12.12.2026 · 58b2679aa, 8308f4efa, 5f2a07914 · gebaut in Welle 4, Prüfung am Ende.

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
