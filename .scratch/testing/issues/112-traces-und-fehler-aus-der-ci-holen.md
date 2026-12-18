# 112: Traces und Fehler eines CI-Laufs für Agenten lesbar

**What to build:** Ein gescheiterter E2E-Fall hinterlässt einen Playwright-Trace, und ein Befehl holt zu einem Pull Request oder Lauf die gescheiterten Fälle mit Meldung, `error-context.md` und Trace auf den Rechner.

**Type:** task

**Status:** ready-for-agent

Aus dem [Review der Testsuite](../../../docs/review/testsuite-review-2026-12-18.md), Befund 1. `tests/e2e/support/harness.mjs` startet kein `context.tracing`; was ein Agent heute aus einem roten Lauf hat, sind Liste, Protokoll und Bildschirmfoto.

## Abnahmekriterien

- [ ] Das Gerüst zeichnet je Fall einen Trace auf und behält ihn nur, wenn der Fall scheitert; der Trace liegt im Diagnose-Artefakt.
  - Prüfung: standard · ein absichtlich roter Fall erzeugt einen Trace, `npx playwright show-trace` öffnet ihn · manual
- [ ] Gemessen: Mehrzeit eines grünen Laufs der Stufe `fake` mit Aufzeichnung; mehr als 5 % braucht eine Entscheidung unter `## Comments`.
  - Prüfung: review · Zeiten zweier Läufe · manual
- [ ] Ein Befehl (etwa `npm run ci:fehler -- <pr|lauf>`) lädt die Artefakte der roten Jobs und gibt je Fall Datei, Titel, erste Meldung und die Pfade zu Kontext und Trace aus.
  - Prüfung: standard · gegen einen roten Lauf ausgeführt · manual
- [ ] `docs/electron-testing.md` („Fehlersuche“) und der Skill `testing` nennen den Befehl.
  - Prüfung: review · manual

## Comments
