---
stage: build
---

# 17: Interaktive Prompts und menschliche Entscheidungen

**What to build:** Promptaufgaben verwenden die bestehende Session-Reservierung. Neue, vorherige, benannte und gewählte Sessions erlauben nie zwei Schreiber.

**Type:** task

**Blocked by:** 12, 14

**Status:** ready-for-agent

[Entscheidungen](../spec.md) · Q08, Q10–12, Q26–27, Q30–33, Q40, Q73, Q76 · [Lieferplan](../specs/umsetzung.md) · [Freigegebener Entwurf](../prototype/workflows/clickdummy.html)

## Abnahmekriterien

- [ ] Promptaufgaben verwenden die bestehende Session-Reservierung. Neue, vorherige, benannte und gewählte Sessions erlauben nie zwei Schreiber.
- [ ] Die Anweisung wird einmal zugestellt. Eine Rückfrage gilt nicht als Erfolg. Bei unbekanntem Zustand bleibt der Lauf angehalten.
- [ ] Lokale Menschenaufgaben zeigen Artefakt, Grund, Folgen und mögliche Ziele. Die Auswahl ist ausdrücklich, korreliert und nur einmal wirksam.
- [ ] Automatisierte Tests belegen den Erfolgsfall und mindestens einen Fehler- oder Grenzfall der beschriebenen Funktion.

## Comments

12.12.2026 · ce21ee605, 9313dea57, 21e70737f · gebaut in Welle 6, Prüfung am Ende.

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
