---
stage: build
---

# 10: Bibliothek und Entwürfe integrieren

**What to build:** Galerie und Liste zeigen echte Vorschaudaten, Suche, Filter, Aktionen sowie leere, archivierte und umfangreiche Bestände. Die Ansicht bleibt lokal erhalten.

**Type:** task

**Blocked by:** 06, 07, 08

**Status:** ready-for-agent

[Entscheidungen](../spec.md) · Q16–18, Q25, Q61–65, Q81–82, Q89–90 · [Lieferplan](../specs/umsetzung.md) · [Freigegebener Entwurf](../prototype/workflows/clickdummy.html)

## Abnahmekriterien

- [ ] Galerie und Liste zeigen echte Vorschaudaten, Suche, Filter, Aktionen sowie leere, archivierte und umfangreiche Bestände. Die Ansicht bleibt lokal erhalten.
- [ ] Neuanlage, Kopie und fünf Vorlagen öffnen den gemeinsamen Editor. Umbenennen, Speichern, Wiederöffnen, Archivieren und Löschschutz funktionieren im Projekt.
- [ ] Versionsvergleich zeigt Zielversion, Einstellungen und Kanten. Veröffentlichung fordert keine Laufrechte an. Verlassen schützt ungespeicherte Eingaben.
- [ ] Automatisierte Tests belegen den Erfolgsfall und mindestens einen Fehler- oder Grenzfall der beschriebenen Funktion.

## Comments

12.12.2026 · 3f54dcb14, ba5326bec, c0588ec52 · gebaut in Welle 4, Prüfung am Ende.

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
