---
description: "Klären, wie mehrere Codex-Konten je CODEX_HOME laufen und ob der Codex-Chat zur CLI-Anmeldung wechselt."
---
# 12: Mehrere Codex-Konten

**What to build:** Ein Grilling entscheidet, wie mehrere Codex-Konten je `CODEX_HOME` registriert werden und was mit der eigenen Chat-Anmeldung von Minimap geschieht.

**Type:** grilling

**Blocked by:** 11

**Status:** ready-for-human

**Plan:** [Entwurf](../specs/konten.md) Q12, Offene Frage 3 · [ADR 0037](../../../docs/adr/0037-konten-als-eigene-konfigurationsordner.md)

Die Chat-Anmeldung von Minimap legt ChatGPT-Tokens verschlüsselt in den App-Daten ab (`src/main/adapters/codex/credentials.ts`). Das widerspricht ADR 0037 und ist in den Bedingungen von OpenAI nicht geregelt. Das App-Server-Protokoll kennt experimentell `accountSession/add`.

## Abnahmekriterien

- [ ] Entschieden ist, wie weitere Codex-Konten je `CODEX_HOME` eingetragen, angemeldet und gewählt werden. Dass der Chat die Anmeldung der CLI nutzt, steht mit D17 fest.
  - Prüfung: review · Entscheidung im Entwurf, ADR bei Bedarf · manual
- [ ] Die Bedingungen von OpenAI zur Anmeldung durch Dritte sind mit Primärquelle festgehalten, Unklares ist als offen markiert.
  - Prüfung: critical · Bestätigung durch den Nutzer · manual

## Comments

2026-12-20: Grilling mit dem Nutzer.
