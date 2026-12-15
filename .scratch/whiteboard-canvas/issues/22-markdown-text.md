# 22: Freier Markdown-Text

**What to build:** Textknoten als freistehende Markdown-Absätze und Überschriften darstellen. Die Schnellbearbeitung unterstützt grundlegende Formatierung.

**Type:** task

**Blocked by:** 19

**Status:** needs-triage

## Abnahmekriterien

- [ ] Text hat keine dauerhafte Kopfzeile, Füllung oder Umrandung. Haftnotiz und Text sind optisch unterscheidbar.
- [ ] Absätze, Überschriften, Hervorhebungen, Listen und Inline-Code nutzen die vorhandene sichere Markdown-Darstellung.
- [ ] Die Leiste bietet Absatz, Überschrift, Fett, Kursiv, Farbe und Ausrichtung. Formatieren einer markierten Passage erhält den restlichen Inhalt.
- [ ] Doppelklick oder F2 öffnet die Quelle. Nach Bearbeitung bleiben Größe, Anschlüsse und Rückgängig konsistent. Die Vorschau zeigt keine Markdown-Steuerzeichen als Kartentitel.

## Comments

[Beispiel](../../whiteboards/prototype/bibliothek/clickdummy.html#text) · [Bestehende Markdown-Darstellung](../../../src/renderer/src/components/canvas/CanvasTextBody.vue)
