---
stage: build
---

# 12: Import und Rücknahme durchgängig prüfen

**What to build:** Die erste Ausbaustufe mit isolierten Quellen, Zielen und Profilen als Nutzerreise absichern.

**Type:** task

**Blocked by:** 10, 11

**Status:** ready-for-agent

[Ausbaustufe 1.0](../specs/import-plan.md) · [Spezifikation](../specs/import.md)

## Abnahmekriterien

- [ ] Ein Ordner mit Namenskonflikt, ignorierter und sensibler Datei durchläuft Vorschau, Import und Verlauf. Quelle und Git-Index bleiben unverändert.
- [ ] Nach Neustart schützt die Rücknahme eine lokale Änderung und stellt ein überschriebenes Original wieder her. Ein Abbruch lässt sich fortsetzen.
- [ ] Die Prüfung dokumentiert Plattform, Bedienbarkeit bei großem Baum und offene Plattformfälle. Es werden keine echten Benutzerdaten verwendet.

## Comments
