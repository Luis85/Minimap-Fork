# 04: Haupt-Worktree und parallele PRs verwalten

**What to build:** Im Arbeitsstand die Hauptarbeitskopie und die Arbeitskopien der einzelnen PRs unterscheiden.

**Type:** task

**Blocked by:** 03

**Status:** needs-triage

## Abnahmekriterien

- [ ] Ein neuer Arbeitsstand erhält einen neuen Haupt-Worktree. Der erste Draft verwendet diesen Worktree ohne eine weitere Arbeitskopie anzulegen.
- [ ] Ein erster PR kann den freien Haupt-Worktree nutzen. Zwei parallele PRs haben getrennte Quellbranches und Arbeitskopien.
- [ ] Die Auswahl eines PRs ändert weder Checkout noch laufende Sessions. Ein belegter Branch verhindert eine doppelte Anlage.
- [ ] Fehlende Arbeitskopie, fehlender Branch und Ordner ohne Git sind unterscheidbar. Erneute Verknüpfung erhält die Arbeitsstand-ID.

## Comments

Grundlage sind die [Spezifikation](../spec.md) und der [Umsetzungsplan](../specs/umsetzung.md).
