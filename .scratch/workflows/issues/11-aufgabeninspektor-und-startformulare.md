---
stage: build
---

# 11: Aufgabeninspektor und Startformulare

**What to build:** Der typabhängige Inspektor zeigt vererbte Werte und lokale Abweichungen für Session, Modell, Rechte, Isolation, Abschluss und Fehlerbehandlung.

**Type:** task

**Blocked by:** 05, 08

**Status:** ready-for-agent

[Entscheidungen](../spec.md) · Q08–12, Q19, Q26–36, Q38, Q40, Q73, Q85 · [Lieferplan](../specs/umsetzung.md) · [Freigegebener Entwurf](../prototype/workflows/clickdummy.html)

## Abnahmekriterien

- [ ] Der typabhängige Inspektor zeigt vererbte Werte und lokale Abweichungen für Session, Modell, Rechte, Isolation, Abschluss und Fehlerbehandlung.
- [ ] Markdown, Skills, Variablen, Dateien und Ausgaben sind auswählbar. Vorschau und Beispielwerte zeigen die aufgelöste Anweisung ohne Geheimnisse.
- [ ] Start- und Menschenformulare sowie Ausgabeschemata lassen sich bearbeiten und prüfen. Unterschiede zwischen interaktiver und verwalteter Aufgabe sind erkennbar.
- [ ] Automatisierte Tests belegen den Erfolgsfall und mindestens einen Fehler- oder Grenzfall der beschriebenen Funktion.

## Comments

12.12.2026 · 908af2337, f94c7fe91, 72dd89317 · gebaut in Welle 4, Prüfung am Ende.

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
