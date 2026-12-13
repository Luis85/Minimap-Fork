---
stage: verify
---

# 45: Verwaltete Artefakte

**What to build:** V2.1 · Explizite Kopie unter artifacts mit Größenlimit und relativem Pfad nachweisen.

**Type:** task

**Blocked by:** 39

**Status:** ready-for-agent

[Plan](../specs/agent-inbox-v2.md), Q141,194 · [V2-45](../specs/inbox-v2-lieferplan.md) · [Vertrag](../specs/inbox-v2-vertrag.md)

## Abnahmekriterien

- [x] Explizite Kopie unter artifacts mit Größenlimit und relativem Pfad nachweisen.
- [x] Symlinks nach außen und Ausführung verhindern.

## Comments

- 12.12.2026 · f92825cb0, 5555cb320, e1f2bc810 · Gebaut in Welle 8, Prüfung am Ende. Verwaltete Kopien nur nach ausdrücklicher Auswahl, 10 MiB pro Datei. Inerte Vorschau bis 256 KiB Text, für Binärdateien nur Größe. Fünf IPC- und Komponententests bestanden.

- 12.12.2026 · a6f78fea9 · Gebaut in Welle 8, Prüfung am Ende. Beim Web-Typecheck zog das Testmodul die Node-Fassung der Fixture ein (TS2591). Nach Umstellung auf reine Renderer-Daten bestanden Vue-Typecheck, Skript-Typecheck und Oxlint.

- 13.12.2026 · Kopie bis 10 MiB, relative Verweise, Ausbruch und passive Vorschau geprüft. `npm run check` (8.694 bestanden, 34 übersprungen), `quality:change` gegen `e31303e0` ohne neue Befunde und Fake-E2E (213/213) bestanden. [Prüfprotokoll](../specs/inbox-v2-uebergabe.md).
