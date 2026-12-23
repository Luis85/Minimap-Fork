---
stage: ready
---

# 46: Bug: Proben von Codex und Antigravity weichen von der Vorschau ab

**What to build:** Die Proben laufen mit genau dem Aufruf, den die Vorschau zeigt: mit Zusatzvariablen und mit Anbieter, Datum und Sprache als Vorlagenvariablen (ADR 0045, Q26).

**Type:** bug

**Status:** ready-for-agent

Aus der Architekturprüfung vom 2026-12-23 (Befund durch Lesen, vor der Änderung ein roter Test).

## Einstiegspunkte (Stand 2c058952d)

- `src/main/adapters/gemini-provider/cli.ts:108-146`: nur `plan.args`, `plan.env` fällt weg; kein `template`.
- `src/main/adapters/codex/call.ts:24-29`, `src/main/adapters/agent-programs/index.ts:83-85`: kein `template`.
- `src/main/adapters/quota/codex.ts:29`: ohne die Abweichungen von `codex.probe`. Vorbild: `quota/index.ts:44`.

## Abnahmekriterien

- [ ] Zusatzvariablen auf `antigravity.probe` gelten bei Anmeldung, Modellen, Version und Hilfe.
  - Prüfung: standard · Unit-Test mit Fake-Prozess, vorher rot · manual
- [ ] `{{date}}` in einem Zusatzargument einer Probe ist beim Start derselbe Text wie in der Vorschau, für alle drei Anbieter.
  - Prüfung: standard · Unit-Test: Plan der Vorschau gleich Plan des Starts · manual
- [ ] Die Hilfeprobe der Codex-Quota nutzt die gespeicherten Abweichungen.
  - Prüfung: standard · Unit-Test · manual

## Comments
