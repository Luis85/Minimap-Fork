# 74: Unbeaufsichtigter Agentenschritt im Worktree des Pull Requests

**What to build:** Ein eingeschalteter Autopilot startet seine Session ohne Klick im Worktree des Pull Requests, nur mit den freigegebenen Rechten.

**Type:** task

**Blocked by:** 72

**Status:** ready-for-agent

Plan: [Autopiloten](../specs/autopiloten.md)

## Abnahmekriterien

- [ ] Fehlt der Worktree, legt Minimap ihn vom Branch des Pull Requests an; ein vorhandener mit fremden Änderungen bleibt unberührt.
  - Prüfung: review · Unit-Test · manual
- [ ] Je Pull Request arbeitet höchstens ein schreibender Lauf; ein von anderen beanspruchter startet nichts.
  - Prüfung: review · Unit-Test · manual
- [ ] Die Session hat nur die beim Einschalten gezeigten Rechte und kann nicht mergen.
  - Prüfung: review · Unit-Test · manual
- [ ] Ausschalten startet nichts Neues und lässt laufende Sessions bestehen.
  - Prüfung: standard · Unit-Test · manual

## Comments

23.12.2026 · Aus dem Wunsch nach mehreren Autopiloten je Projekt.
