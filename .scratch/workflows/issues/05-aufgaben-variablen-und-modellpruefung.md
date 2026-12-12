---
stage: build
---

# 05: Aufgaben, Variablen und Modellprüfung

**What to build:** Valibot prüft Startfelder, Ein- und Ausgaben, Vorlagen, Abhängigkeiten und begrenzte Bedingungen ohne freie Codeauswertung.

**Type:** task

**Blocked by:** 01

**Status:** ready-for-agent

[Entscheidungen](../spec.md) · Q09–12, Q22, Q26–32, Q41–46, Q74–75 · [Lieferplan](../specs/umsetzung.md) · [Freigegebener Entwurf](../prototype/workflows/clickdummy.html)

## Abnahmekriterien

- [ ] Valibot prüft Startfelder, Ein- und Ausgaben, Vorlagen, Abhängigkeiten und begrenzte Bedingungen ohne freie Codeauswertung.
- [ ] Fehlende Start- oder Endereignisse, unerreichbare Aufgaben, offene Pfade, ungültige Verweise, Zyklen in Aufgabenlisten und fehlende Abschlussregeln liefern elementbezogene Befunde.
- [ ] Unvollständige Entwürfe bleiben speicherbar. Fehler sperren Veröffentlichung und produktiven Start, Hinweise allein nicht.
- [ ] Automatisierte Tests belegen den Erfolgsfall und mindestens einen Fehler- oder Grenzfall der beschriebenen Funktion.

## Comments

12.12.2026 · 8a4d10856 · gebaut in Welle 2, Prüfung am Ende.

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
