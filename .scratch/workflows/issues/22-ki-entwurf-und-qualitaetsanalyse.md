---
stage: build
---

# 22: KI-Entwurf und Qualitätsanalyse

**What to build:** Freitext erzeugt über eine autorisierte Session einen geprüften Entwurf. Unbekannte Zuordnungen bleiben sichtbar und lösen nichts aus.

**Type:** task

**Blocked by:** 10, 11, 14, 17

**Status:** ready-for-agent

[Entscheidungen](../spec.md) · Q58–60, Q88 · [Lieferplan](../specs/umsetzung.md) · [Freigegebener Entwurf](../prototype/workflows/clickdummy.html)

## Abnahmekriterien

- [ ] Freitext erzeugt über eine autorisierte Session einen geprüften Entwurf. Unbekannte Zuordnungen bleiben sichtbar und lösen nichts aus.
- [ ] Änderungsvorschläge sind auf Auswahl oder Modell anwendbar, einzeln prüfbar, verwerfbar und rückgängig zu machen.
- [ ] Regelbasierte Hinweise zu Aufwand, Rechten, Schleifen und fehlender Wiederherstellung sind ohne KI verfügbar. KI-Analyse erfordert einen ausdrücklichen Aufruf.
- [ ] Automatisierte Tests belegen den Erfolgsfall und mindestens einen Fehler- oder Grenzfall der beschriebenen Funktion.

## Comments

12.12.2026 · f81d03a24, 46f28b1ba, 56b79aa40, 84903543a, ff63284a4, 6be046adc · gebaut in Welle 7, Prüfung am Ende.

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
