---
stage: verify
---

# 18: Kategorie, Labels und Quelldateien

**What to build:** Ein Check nennt seine Kategorie, beliebige Labels und die Quelldateien, für die er wesentlich ist. Danach lässt sich filtern.

Plan: [Lokale Checks](../spec.md), E13 und E14, V11

**Type:** task

**Blocked by:** None

**Status:** ready-for-agent

## Hinweise

- Drei freiwillige Felder in derselben YAML-Datei: `category` (ein Wort), `labels` und `covers` (Pfade oder Muster ab dem Projektordner).
- Sie ordnen nur ein. Sie gehören darum nicht zur Fassung, die der Mensch freigibt: Ein neues Label verlangt keine neue Freigabe und macht kein Ergebnis ungültig.

## Abnahmekriterien

- [x] `checks.list` nennt Kategorie, Labels und Quelldateien und filtert danach.
  - Prüfung: standard · Unit-Test · manual
  - Beleg: test · `tests/unit/main/app/serve-core.checks.test.ts`, `tests/unit/shared/checks/definitions.test.ts`
- [x] Ein Muster, das aus dem Projekt hinausführt, wird mit Feld und Grund gemeldet.
  - Prüfung: standard · Unit-Test · manual
  - Beleg: test · `tests/unit/shared/checks/definitions.test.ts`
- [x] Ein geändertes Label oder Muster lässt Freigabe und Ergebnis gelten.
  - Prüfung: critical · Unit-Test · manual
  - Beleg: test · `tests/unit/shared/checks/workflows.test.ts`

## Comments

- 2026-12-30 · Aus dem Wunsch des Nutzers geschnitten (Wortlaut in der Spec, E11 bis E15). V9 bis V12 am selben Tag angenommen.
- 2026-12-30 · Gebaut für Agenten und CLI. In den Ansichten kommen Kategorie und Labels mit 21.
