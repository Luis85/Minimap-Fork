---
stage: build
---

# 16: Läufe überwachen und steuern

**What to build:** Das Live-Diagramm zeigt Textstatus je Zweig, Aktivität, Zeitverlauf, Variablen, Artefakte und Protokoll. Seitenleiste und Arbeitsbereich erlauben gezielte Rückkehr.

**Type:** task

**Blocked by:** 12, 13, 14

**Status:** ready-for-agent

[Entscheidungen](../spec.md) · Q23–25, Q50–53, Q56–57, Q77–79, Q83–84 · [Lieferplan](../specs/umsetzung.md) · [Freigegebener Entwurf](../prototype/workflows/clickdummy.html)

## Abnahmekriterien

- [ ] Das Live-Diagramm zeigt Textstatus je Zweig, Aktivität, Zeitverlauf, Variablen, Artefakte und Protokoll. Seitenleiste und Arbeitsbereich erlauben gezielte Rückkehr.
- [ ] Eingriffe, Freigaben, Abgleich und Neustart benennen Wirkung und Quellfassung. Das Zurücksetzen einer Simulation ist von einem echten Neustart getrennt.
- [ ] Berichte als Markdown und JSON enthalten Entscheidungen, Ressourcen und offene Punkte. Status bleibt bei kleinem Zoom und per Tastatur erkennbar.
- [ ] Automatisierte Tests belegen den Erfolgsfall und mindestens einen Fehler- oder Grenzfall der beschriebenen Funktion.

## Comments

12.12.2026 · 68af34064, 263dcc8f4, cb55faef6 · gebaut in Welle 6, Prüfung am Ende.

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
