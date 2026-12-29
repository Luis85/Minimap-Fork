# 05: Checks starten bei Pull Requests

**What to build:** Freigegebene Checks laufen von selbst, wenn ein Ereignis aus `on` eintritt, und prüfen genau den Commit des Pull Requests.

Plan: [Lokale Checks](../spec.md)

**Type:** task

**Blocked by:** 04

**Status:** ready-for-agent

## Hinweise

- Vorhandene Auslöser und Grenzen der Autopiloten nutzen, keinen eigenen Beobachter bauen.
- `commit-pushed` gibt es erst mit PR #372. Die beiden anderen Ereignisse brauchen es nicht.

## Abnahmekriterien

- [ ] `opened` und `ready-for-review` starten den Check in einem eigenen Worktree vom Stand des Pull Requests. Der Arbeitsordner eines Agenten oder Nutzers bleibt unberührt.
  - Prüfung: critical · Test mit echtem Git · manual
- [ ] Der geprüfte Commit steht am Ergebnis, auch wenn seit dem Ereignis ein neuerer kam.
  - Prüfung: standard · Unit-Test · manual
- [ ] Nach dem Merge von PR #372 startet auch ein neuer Commit den Check und beendet den Lauf zum alten.
  - Prüfung: standard · Unit-Test · manual
- [ ] Ein Pull Request aus einem Fork startet nichts. Ein geänderter Check wartet sichtbar auf Freigabe.
  - Prüfung: critical · Unit-Test · manual
- [ ] Je Projekt läuft höchstens ein Check gleichzeitig, weitere warten. Der Worktree wird danach aufgeräumt.
  - Prüfung: standard · Unit-Test · manual

## Comments

- 2026-12-29 · Aus dem Wunsch des Nutzers geschnitten.
