# 05: PR aus einem Arbeitsstand erstellen

**What to build:** Die Anlage nach start-pr mit dem aktuellen Arbeitsstand und einer optionalen Auswahl aus seinem Umfang beginnen.

**Type:** task

**Blocked by:** 01, 04

**Status:** needs-triage

## Abnahmekriterien

- [ ] Im leeren und im belegten Stand ist PR erstellen erreichbar. Die Vorschau zeigt Titel, Umfang, Branch, Basis, Arbeitskopie und Veröffentlichungsziel.
- [ ] Nach Bestätigung verweist der neue Record auf den Stand. Der PR öffnet sich im Detail und erscheint in beiden Listen.
- [ ] Abbruch vor Bestätigung bleibt folgenlos. Nach Teilerfolg setzt ein erneuter Versuch ohne doppelte Records oder Worktrees fort. Die lokale Anlage funktioniert ohne GitHub.

## Comments

Grundlage sind die [Spezifikation](../spec.md) und der [Umsetzungsplan](../specs/umsetzung.md).
