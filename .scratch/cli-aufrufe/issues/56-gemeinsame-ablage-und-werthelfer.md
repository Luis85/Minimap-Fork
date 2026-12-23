---
stage: ready
---

# 56: Gemeinsame Ablage und Werthelfer der Aufrufe

**What to build:** Laden, Merken, Melden und Schreiben der gespeicherten Abweichungen gibt es einmal, ebenso das Auslesen von Werten und der eine Zugang zu Prompttexten.

**Type:** task

**Blocked by:** 53, 54, 55

**Status:** ready-for-agent

Aus der Architekturprüfung vom 2026-12-23 (Befund durch Lesen, vor der Änderung ein roter Test).

## Einstiegspunkte (Stand 2c058952d)

- `src/main/prompts/index.ts:54-90`, `src/main/cli-calls/overrides.ts:143-186`, `src/main/cli-calls/programs.ts:64-105`; `cli-calls.json` wird zweimal gelesen und gemerkt.
- Auslesen von `CallValue`: `compose.ts:109`, `profile-loosening.ts:37`, `start-profiles.ts:40`, `template.ts:119`, `claude-runs.ts:358`, `codex.ts:33`, `profiles.ts:248`, `preview.ts:136`, `src/shared/autopilot/autopilot-profile.ts:37`.
- `src/shared/prompts/compose.ts:25-28` (`PromptText`, ohne Bausteine) neben `text-of.ts` (`PromptTextOf`).

## Abnahmekriterien

- [ ] Ein Helfer für die Ablage; `cli-calls.json` hat einen Zwischenspeicher, eine kaputte Datei steht einmal im Protokoll, gescheitertes Schreiben auch bei Programmen.
  - Prüfung: standard · Unit-Test · manual
- [ ] `textValue` und `listValue` in `values.ts` ersetzen die eigenen Fassungen.
  - Prüfung: standard · Suche im Code, bestehende Tests grün · manual
- [ ] Turns von Claude und Antigravity füllen Bausteine in Prompttexten; `PromptText` und `defaultPromptText` sind entfernt.
  - Prüfung: standard · Unit-Test mit Baustein in `turn.decision` · manual
- [ ] Exporte ohne Nutzer außerhalb der Tests sind entfernt.
  - Prüfung: standard · `npm run quality:change` · manual

## Comments
