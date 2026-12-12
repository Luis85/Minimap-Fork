---
stage: build
---

# 15: Portabilität und Dokumentation

**What to build:** Standard-XML und Minimap-Paket sind getrennte Exportwege. Das Paket enthält Manifest, Abhängigkeiten und Dokumentation ohne lokale Freigaben, Historie oder Geheimnisse.

**Type:** task

**Blocked by:** 07, 10

**Status:** ready-for-agent

[Entscheidungen](../spec.md) · Q17–18, Q61–65, Q69 · [Lieferplan](../specs/umsetzung.md) · [Freigegebener Entwurf](../prototype/workflows/clickdummy.html)

## Abnahmekriterien

- [ ] Standard-XML und Minimap-Paket sind getrennte Exportwege. Das Paket enthält Manifest, Abhängigkeiten und Dokumentation ohne lokale Freigaben, Historie oder Geheimnisse.
- [ ] Import prüft Pfade und Zuordnungen vor Übernahme. Persönliche Vorlagen benötigen pro Projekt Aktivierung.
- [ ] Dokumentation und Versionsvergleich enthalten Ein- und Ausgaben, Aufgaben, Rechte, Regeln, Abhängigkeiten und Änderungen. Markdown-Export ist geprüft.
- [ ] Automatisierte Tests belegen den Erfolgsfall und mindestens einen Fehler- oder Grenzfall der beschriebenen Funktion.

## Comments

12.12.2026 · c66677d4f · gebaut in Welle 5, Prüfung am Ende.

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
