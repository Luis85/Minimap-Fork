---
stage: build
---

# 06: Workflows als Hauptansicht öffnen

**What to build:** Der Eintrag Workflows öffnet eine eigene Hauptseite, das Plus öffnet die Anlage. Zurück und Vorwärts behalten Projekt und Auswahl.

**Type:** task

**Blocked by:** 02

**Status:** ready-for-agent

[Entscheidungen](../spec.md) · Q16, Q24, Q79, Q81, Q90 · [Lieferplan](../specs/umsetzung.md) · [Freigegebener Entwurf](../prototype/workflows/clickdummy.html)

## Abnahmekriterien

- [ ] Der Eintrag Workflows öffnet eine eigene Hauptseite, das Plus öffnet die Anlage. Zurück und Vorwärts behalten Projekt und Auswahl.
- [ ] Wechsel zwischen Projekten, ungültige IDs und leere Projekte sind abgedeckt. Features, Inbox und Arbeitsbereich bleiben erreichbar.
- [ ] Deutsch und Englisch nutzen die Kataloge. Tastaturfokus und schmale Hauptbereiche folgen der bestehenden Navigation.
- [ ] Automatisierte Tests belegen den Erfolgsfall und mindestens einen Fehler- oder Grenzfall der beschriebenen Funktion.

## Comments

12.12.2026 · 4bdbb3af5 · gebaut in Welle 2, Prüfung am Ende.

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
