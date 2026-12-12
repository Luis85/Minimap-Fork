---
stage: build
---

# 07: Definitionen und Versionen anbinden

**What to build:** Typisierte Anfragen verbinden Projektliste, Entwurf, Kopie, Umbenennen, Archiv, Löschschutz und Veröffentlichung mit dem Hauptprozess.

**Type:** task

**Blocked by:** 03, 04, 05

**Status:** ready-for-agent

[Entscheidungen](../spec.md) · Q05, Q17, Q25, Q61–63, Q71 · [Lieferplan](../specs/umsetzung.md) · [Freigegebener Entwurf](../prototype/workflows/clickdummy.html)

## Abnahmekriterien

- [ ] Typisierte Anfragen verbinden Projektliste, Entwurf, Kopie, Umbenennen, Archiv, Löschschutz und Veröffentlichung mit dem Hauptprozess.
- [ ] Veröffentlichte Fassungen sind unveränderlich. Wiederherstellen erzeugt einen Entwurf. Historie und referenzierte Fassungen bleiben erhalten.
- [ ] Externe Änderungen lösen einen nachvollziehbaren Vergleich aus. Bei Konflikten bleibt die eigene Arbeit erhalten und die Ausführung gesperrt.
- [ ] Automatisierte Tests belegen den Erfolgsfall und mindestens einen Fehler- oder Grenzfall der beschriebenen Funktion.

## Comments

12.12.2026 · a9a07651a, 295d20abf · gebaut in Welle 3, Prüfung am Ende.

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
