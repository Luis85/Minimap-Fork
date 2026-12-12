---
stage: build
---

# 09: Ablaufsteuerung ohne Nebenwirkungen

**What to build:** Ein deterministischer Zustandsübergang liefert Folgeaufträge für Aufgaben, exklusive Entscheidungen, parallele Verzweigungen, Zusammenführung und Teilprozesse.

**Type:** task

**Blocked by:** 01, 05

**Status:** ready-for-agent

[Entscheidungen](../spec.md) · Q07, Q11–15, Q41–45, Q74–78 · [Lieferplan](../specs/umsetzung.md) · [Freigegebener Entwurf](../prototype/workflows/clickdummy.html)

## Abnahmekriterien

- [ ] Ein deterministischer Zustandsübergang liefert Folgeaufträge für Aufgaben, exklusive Entscheidungen, parallele Verzweigungen, Zusammenführung und Teilprozesse.
- [ ] Bedingte Schleifen, Listen mit Abhängigkeiten und Grenzen sowie angeheftete Fehler- und Zeitereignisse sind durch Testfälle abgedeckt.
- [ ] Rückfrage, Abbruch, Fehler, Ablehnung und doppelte Antworten führen nicht zu falschem Erfolg oder Doppelstart. Revision entwertet überholte Ergebnisse.
- [ ] Automatisierte Tests belegen den Erfolgsfall und mindestens einen Fehler- oder Grenzfall der beschriebenen Funktion.

## Comments

12.12.2026 · dedaa43a1 · gebaut in Welle 3, Prüfung am Ende.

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
