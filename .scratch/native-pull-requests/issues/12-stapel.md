# 12: Abhängigkeiten zwischen PRs auflösen

**What to build:** Aus Quell- und Zielbranches einen aufklappbaren Stapel ableiten.

**Type:** task

**Blocked by:** 07

**Status:** needs-triage

## Abnahmekriterien

- [ ] Explizite Blocker aus blocked_by sind von Branch-Abhängigkeiten unterscheidbar. Zwei PRs im selben Arbeitsstand sind zunächst unabhängig.
- [ ] Ein dreistufiger Stapel zeigt direkte Nachfolger. Zyklische oder mehrdeutige Daten führen zu einem Hinweis statt einer Endlosschleife.
- [ ] Nach Zielwechsel werden Abhängigkeiten aktualisiert. Ein noch benötigter Branch ist gegen Aufräumen geschützt.

## Comments

Grundlage sind die [Spezifikation](../spec.md) und der [Umsetzungsplan](../specs/umsetzung.md).
