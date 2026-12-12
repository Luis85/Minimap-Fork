---
stage: build
---

# 23: Externe Dienste und Veröffentlichung

**What to build:** HTTP-Aktionen und Pull Requests verwenden ausgewählte Ziele und lokal zugelassene Verbindungen. Ausgehende Daten sind vorab prüfbar.

**Type:** task

**Blocked by:** 18, 19

**Status:** ready-for-agent

[Entscheidungen](../spec.md) · Q34, Q49, Q54, Q66–68 · [Lieferplan](../specs/umsetzung.md) · [Freigegebener Entwurf](../prototype/workflows/clickdummy.html)

## Abnahmekriterien

- [ ] HTTP-Aktionen und Pull Requests verwenden ausgewählte Ziele und lokal zugelassene Verbindungen. Ausgehende Daten sind vorab prüfbar.
- [ ] Externe Veröffentlichung und Kompensation erfordern die passende ausdrückliche Freigabe. Unklarer Ausgang wird abgeglichen.
- [ ] Tests mit Fakes prüfen verweigerte Rechte, Zeitüberschreitung und Schutz von Geheimnissen ohne Netzwerkzugriff.
- [ ] Automatisierte Tests belegen den Erfolgsfall und mindestens einen Fehler- oder Grenzfall der beschriebenen Funktion.

## Comments

12.12.2026 · a41b77014, 84a7646b1 · gebaut in Welle 8, Prüfung am Ende.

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
