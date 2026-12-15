# 03: Zeichnen und strukturieren

**What to build:** Haftnotizen und Freihandlinien ergänzen. Formen, Farben und Pfeile aus der vorhandenen Stilleiste nutzen. Die Erweiterung der Gruppenknoten folgt in [09](09-rahmen.md).

**Type:** task

**Blocked by:** 07, whiteboard-vorlagen/01

**Status:** ready-for-agent

Plan: [whiteboard-canvas/spec.md](../spec.md), Entscheidungen 1, 4, 35.

## Abnahmekriterien

- [ ] Werkzeuge, Auswahl, Zoom und Verschieben funktionieren auch bei schmaler Ansicht. Für die Bedienung gibt es Tastaturwege.
- [ ] Die neuen Zeichenelemente verändern keine Gruppenzuordnungen der Bibliothek.
- [ ] Rückgängig, Wiederholen, Vorlagen und erneutes Öffnen erhalten Haftnotizen und Striche. JSON Canvas und unbekannte Erweiterungen bleiben erhalten.
- [ ] Ein Roundtrip-Test und ein Beispiel dokumentieren die Darstellung neuer Elemente außerhalb von Minimap. Bei inkompatiblen Änderungen ist das Original geschützt.
- [ ] Eine Haftnotiz und ein Freihandstrich lassen sich anlegen, bewegen und entfernen. Ein abgebrochener Strich hinterlässt keine Änderung. Speichern und Laden bewahren unbekannte Felder und die Erweiterung nach Entscheidung 35.

## Comments

[Editor im Clickdummy](../../whiteboards/prototype/bibliothek/clickdummy.html#editor)

15.12.2026 · Übergabe an den Autopilot. Freihand und Haftnotizen im bestehenden Editor.
