---
description: "Klären, wie mehrere Codex-Konten je CODEX_HOME laufen, während der Codex-Chat seine eigene Anmeldung behält."
---
# 12: Mehrere Codex-Konten

**What to build:** Ein Grilling entscheidet, wie mehrere Codex-Konten je `CODEX_HOME` registriert werden und wie der Chat mit seiner eigenen Anmeldung dazu passt.

**Type:** grilling

**Blocked by:** ein zweites Codex-Konto des Nutzers (D27)

**Status:** needs-info

**Plan:** [Entwurf](../specs/konten.md) Q12, Offene Frage 3 · [ADR 0037](../../../docs/adr/0037-konten-als-eigene-konfigurationsordner.md)

Die Chat-Anmeldung von Minimap legt ChatGPT-Tokens verschlüsselt in den App-Daten ab (`src/main/adapters/codex/credentials.ts`). ADR 0037 führt das als Ausnahme (D33). Das App-Server-Protokoll kennt experimentell `accountSession/add`.

## Abnahmekriterien

- [ ] Entschieden ist, wie weitere Codex-Konten je `CODEX_HOME` eingetragen, angemeldet und gewählt werden. Der Chat behält seine eigene Anmeldung (D33).
  - Prüfung: review · Entscheidung im Entwurf, ADR bei Bedarf · manual
- [ ] Die Bedingungen von OpenAI zur Anmeldung durch Dritte sind mit Primärquelle festgehalten, Unklares ist als offen markiert.
  - Prüfung: critical · Bestätigung durch den Nutzer · manual

## Comments

2026-12-20: Grilling mit dem Nutzer.

2026-12-24: Ruht (D27). Der Nutzer hat ein Codex-Konto; ein zweites ginge vorerst nur im Terminal.

2026-12-26: Der Chat zieht nicht mehr um (D33), Ticket 16 entfällt. Primärquellen zur Anmeldung durch Dritte stehen im Nachtrag der [Recherche](../research/konten/anbieter-und-bedingungen.md); die Bestätigung durch den Nutzer steht noch aus.
