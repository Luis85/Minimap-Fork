---
stage: verify
---

# 32: Eine Welle erst nach grüner Prüfung pushen

**What to build:** `implement-feature` verlangt vor jedem Push des Integrationszweigs ein grünes `check:push` und das gelesene Ergebnis des vorigen CI-Laufs.

**Type:** task

**Blocked by:** 31

**Status:** ready-for-agent

Anlass: [Retro zu PR #278](../../../docs/retros/pr-claude-sandbox-projekt-9ca4c4-ef5e7c0.md). Dieselben drei Befunde gingen zweimal in die CI, eine Stunde auseinander.

## Abnahmekriterien

- [x] Schritt 4 nennt beide Bedingungen, auch für kleine Nacharbeiten nach einem Merge
  - Prüfung: review · Skill gelesen · manual
- [x] Ein roter Lauf wird behoben, bevor die nächste Welle dazukommt
  - Prüfung: review · Skill gelesen · manual

## Comments

2026-12-23: In `implement-feature` umgesetzt (Schritt 4, Punkt 5). Nur Anleitung, kein Test; ob sie trägt, zeigt der nächste Lauf.
