---
stage: ready
---

# 51: Bug: Workflows kennen das Profil `workspace` nicht überall

**What to build:** Inspektor, Import und Export von Workflows nehmen `workspace`; `edit` bleibt lesbar (Q10).

**Type:** bug

**Status:** ready-for-agent

Aus der Architekturprüfung vom 2026-12-23 (Befund durch Lesen, vor der Änderung ein roter Test).

## Einstiegspunkte (Stand 2c058952d)

- `src/shared/workflows/skill/read.ts:10,36-45`: nur `edit`; sonst gelten für die ganze Aufgabe die Vorgaben.
- `src/shared/workflows/portable.ts:45`, `src/renderer/src/components/workflows/inspector/WorkflowExecution.vue:25,46-50`.
- Rangfolge doppelt: `src/main/workflows/policy/plan.ts:17`, `src/main/agent-inbox/profile-writer.ts:64`. Vorhanden: `storedCapabilityProfileSchema` in `src/shared/agent-provider.ts`.

## Abnahmekriterien

- [ ] Der Export einer Aufgabe mit `workspace` behält Modell, Zeitlimit, Warten und Rechte; mit `edit` ebenso.
  - Prüfung: standard · Unit-Test, vorher rot · manual
- [ ] Der Inspektor bietet `workspace` an, zeigt sein Wort und liest `edit` als `workspace`.
  - Prüfung: standard · Komponententest · manual
- [ ] Eine Rangfolge der Profile neben dem Schema.
  - Prüfung: standard · Suche im Code, bestehende Tests grün · manual

## Comments
