---
stage: build
---
# 77: Vorlagen „Umsetzen“, „Review“ und „Retro“

**What to build:** Drei mitgelieferte Workflows bilden zusammen die Kette von `ready-for-dev` bis zum Entwurf mit Verbesserungen.

**Type:** task

**Blocked by:** 73, 74, 76

**Status:** ready-for-agent

Plan: [Autopiloten](../specs/autopiloten.md)

## Abnahmekriterien

- [ ] In einem Testprojekt läuft die Kette von `ready-for-dev` bis `done` ohne Klick, nach dem Merge entsteht der Entwurf der Retro.
  - Prüfung: review · Lauf mit gestelltem GitHub, danach einmal echt · manual
- [ ] Ein Befund im Review führt zurück in den Entwurf mit Kommentar und „braucht dich“, ohne neuen Start.
  - Prüfung: standard · Unit-Test · manual
- [ ] Der Pull Request der Retro löst keine weitere Retro aus.
  - Prüfung: standard · Unit-Test · manual
- [ ] Kein Workflow mergt oder schließt Tickets.
  - Prüfung: review · Unit-Test · manual

## Comments

23.12.2026 · Aus dem Wunsch nach mehreren Autopiloten je Projekt.

24.12.2026 · Gebaut. Vorlagen aus der Erweiterung Pull Requests, mit zwei Klicks an; Lauf nach dem Merge auf neuem Branch vom geholten Zielbranch; `done` zählt nur frisch und auf dem geprüften Commit; kein Start am selbst geöffneten Pull Request; ein `merged` bei geschlossener App startet nach dem Öffnen. Die Kette läuft im Test mit gestelltem GitHub. Offen: der eine echte Lauf gegen GitHub mit dem Nutzer.
