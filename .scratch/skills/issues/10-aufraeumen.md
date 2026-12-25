# 10: Umbenennen, duplizieren und löschen

**What to build:** Das Menü eines Skills benennt um, dupliziert und löscht, mit Blick auf betroffene Skills und Workflows.

**Type:** task

**Blocked by:** 07, 09

**Status:** needs-triage

Plan: [Spezifikation](../spec.md) · D5, D9, D19 · [ADR 0056](../../../docs/adr/0056-projekt-skills-bearbeiten.md)

## Abnahmekriterien

- [ ] Umbenennen zeigt vorher alle Skills und Workflows, die darauf verweisen, und den Unterschied je Datei.
  - Prüfung: review · Verweis aus Skill und aus Workflow · studio
- [ ] Umbenennen ändert Verweise in Skills und Workflow-Entwürfen; veröffentlichte Fassungen bleiben unverändert und stehen vorher mit „braucht neue Fassung“ in der Vorschau.
  - Prüfung: critical · Entwurf und veröffentlichte Fassung mit demselben Skill · studio
- [ ] Umbenennen und Löschen wirken in beiden Ordnern; misslingt ein Teil, sagt Minimap, was geschehen ist.
  - Prüfung: critical · Fehler nach dem ersten Ordner · manual
- [ ] Duplizieren legt einen unabhängigen Skill mit freiem Namen an, auch aus einem persönlichen Skill ins Projekt.
  - Prüfung: standard · Projekt und persönlich · studio
- [ ] Vor dem Löschen stehen Ordner, Nutzer des Skills und der Hinweis auf Änderungen, die nicht in Git stehen.
  - Prüfung: critical · mit und ohne ungesicherte Änderungen, ohne Git · studio

## Comments

25.12.2026 · Geklärt (D19): Entwürfe werden angepasst, betroffene veröffentlichte Fassungen nur genannt.
