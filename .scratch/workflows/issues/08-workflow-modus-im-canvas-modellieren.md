---
stage: build
---

# 08: Workflow-Modus im Canvas modellieren

**What to build:** Start, Aufgaben, Verzweigungen und Ende lassen sich per Palette, Tastatur und Kontext-Plus anlegen und verbinden. Verschieben allein verändert keine Folge.

**Type:** task

**Blocked by:** 01, 02, 04, 05

**Status:** ready-for-agent

[Entscheidungen](../spec.md) · Q02, Q19–22, Q41, Q46, Q83–86 · [Lieferplan](../specs/umsetzung.md) · [Freigegebener Entwurf](../prototype/workflows/clickdummy.html)

## Abnahmekriterien

- [ ] Start, Aufgaben, Verzweigungen und Ende lassen sich per Palette, Tastatur und Kontext-Plus anlegen und verbinden. Verschieben allein verändert keine Folge.
- [ ] Kanten, Bahnen und eingebettete Teilprozesse sind bearbeitbar. Automatisches Layout, Kopieren, Einfügen, Rückgängig und Wiederholen bleiben lokal zum Dokument.
- [ ] Semantischer Zoom und zugängliche Namen erhalten die Bedeutung. F6 wechselt zur Auswahl zurück. Prüfung führt zum betroffenen Element.
- [ ] Automatisierte Tests belegen den Erfolgsfall und mindestens einen Fehler- oder Grenzfall der beschriebenen Funktion.

## Comments

12.12.2026 · c676e06bc · gebaut in Welle 3, Prüfung am Ende.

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
