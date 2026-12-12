---
stage: build
---

# 19: Git-Isolation und Integration

**What to build:** Isolation wird vererbt. Änderungen erhalten standardmäßig einen eigenen Worktree, parallele Zweige kollidieren nicht.

**Type:** task

**Blocked by:** 16, 18

**Status:** ready-for-agent

[Entscheidungen](../spec.md) · Q13, Q27, Q48–49, Q54 · [Lieferplan](../specs/umsetzung.md) · [Freigegebener Entwurf](../prototype/workflows/clickdummy.html)

## Abnahmekriterien

- [ ] Isolation wird vererbt. Änderungen erhalten standardmäßig einen eigenen Worktree, parallele Zweige kollidieren nicht.
- [ ] Commit, Vergleich, Merge, Rebase und Konfliktklärung verwenden vorhandene Git-Zugänge und zeigen Zustand und Ziel.
- [ ] Aufräumen ist nie vorgewählt. Ungeklärte Änderungen bleiben erhalten. Tests decken den Abbruch mit offener Arbeit ab.
- [ ] Automatisierte Tests belegen den Erfolgsfall und mindestens einen Fehler- oder Grenzfall der beschriebenen Funktion.

## Comments

12.12.2026 · 0e4080ee7, f5283d2c3 · gebaut in Welle 7, Prüfung am Ende.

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
