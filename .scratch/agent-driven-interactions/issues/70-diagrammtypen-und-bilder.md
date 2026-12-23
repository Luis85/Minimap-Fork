# 70: Erweiterbare Diagrammtypen und Bilder ohne App

**What to build:** Eine Diagrammdatei mit C4-Modell und Mermaid wird ohne App geprüft und als Bild gezeichnet, auf jeder Detailstufe und mit Fokus.

**Type:** task

**Status:** claimed

Plan: [Diagramme ohne laufende App](../specs/diagramme-ohne-app.md)

## Abnahmekriterien

- [ ] Ein neuer Typ braucht eine Datei und eine Zeile in der Liste; Prüfung, Bild, Story und Anleitung nehmen ihn ohne weitere Änderung.
- [ ] Alle sieben C4-Sichten und Mermaid ergeben je ein eigenständiges SVG, zweimal gezeichnet gleich.
- [ ] Fehler nennen Stelle und Regel; Belege dürfen überall im Projekt liegen, aber nicht außerhalb.
- [ ] Der Fokus hebt Teile hervor, ohne die Anordnung zu ändern.

## Comments

- 2026-12-23: Umgesetzt. Typecheck, oxlint, `quality:change` und die betroffenen Unit-Tests (30687) sind lokal grün. Kriterien bleiben offen, bis die CI auf dem Commit grün ist.
