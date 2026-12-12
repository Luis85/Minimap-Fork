---
stage: build
---

# 14: Lokale Rechte, Kosten und Geheimnisse

**What to build:** Vor jedem Effekt werden lokale Freigabe, Profil, Umgebung, Ziel und Fassungsstand neu geprüft. Import und Öffnen erteilen keine Rechte.

**Type:** task

**Blocked by:** 07, 12

**Status:** ready-for-agent

[Entscheidungen](../spec.md) · Q14, Q27, Q35, Q55, Q66–68, Q71 · [Lieferplan](../specs/umsetzung.md) · [Freigegebener Entwurf](../prototype/workflows/clickdummy.html)

## Abnahmekriterien

- [ ] Vor jedem Effekt werden lokale Freigabe, Profil, Umgebung, Ziel und Fassungsstand neu geprüft. Import und Öffnen erteilen keine Rechte.
- [ ] Der Start zeigt betroffene Aufgaben je Recht ohne Vorwahl. Widerruf, Budgetüberschreitung und Änderungen halten den betroffenen Schritt mit Grund an.
- [ ] Sichere lokale Geheimnisreferenzen verlassen den Speicher nur für zugelassene Aktionen. Protokoll, Export und Vorschau bleiben frei von Geheimnissen. Schätzung und Messwert sind getrennt.
- [ ] Automatisierte Tests belegen den Erfolgsfall und mindestens einen Fehler- oder Grenzfall der beschriebenen Funktion.

## Comments

12.12.2026 · 0de398d70, 6aea74420 · gebaut in Welle 5, Prüfung am Ende.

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
