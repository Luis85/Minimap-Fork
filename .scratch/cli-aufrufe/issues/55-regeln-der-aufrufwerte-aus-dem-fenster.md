---
stage: ready
---

# 55: Regeln der Aufrufwerte aus dem Fenster nach shared und main

**What to build:** Ob ein Wert lockert und was der abgesicherte Modus schreibt, entscheidet nicht mehr das Fenster.

**Type:** task

**Blocked by:** 50

**Status:** ready-for-agent

Aus der Architekturprüfung vom 2026-12-23 (Befund durch Lesen, vor der Änderung ein roter Test).

## Einstiegspunkte (Stand 2c058952d)

- `src/renderer/src/settings/call-view.ts` (`LOOSENING`, `looseningOf`); Vorbild `src/shared/cli-calls/profile-loosening.ts`.
- `src/renderer/src/stores/cli-calls.ts:70-83`, `src/renderer/src/components/settings/ProviderClaudeSafeMode.vue`, `src/main/cli-calls/overrides.ts:158-200`.

## Abnahmekriterien

- [ ] Die Regel der Lockerung steht am Eintrag des Katalogs; ein Richtlinieneintrag ohne Angabe scheitert im Test des Katalogs.
  - Prüfung: standard · Unit-Test · manual
- [ ] Der abgesicherte Modus ist ein Schreibvorgang im Hauptprozess: alle Wege oder keiner, ein Ereignis; der Schalter zeigt auch einen gemischten Stand.
  - Prüfung: standard · Unit-Test mit gescheitertem Schreiben, Komponententest · manual
- [ ] „Gleich der Vorgabe heißt zurücksetzen“ gilt an einer Stelle für Werte und Profile.
  - Prüfung: standard · Unit-Test · manual

## Comments

2026-12-23, Nutzerentscheidung: Auch `--restricted` („mehr Werkzeuge“) und `--no-chrome` („nutzt Chrome“) zeigen beim Entfernen die Folge.
