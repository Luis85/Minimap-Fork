# 11: Beziehungen zwischen Karten

**What to build:** Den vorhandenen Canvas-Kanten einen optionalen Beziehungstyp geben. Im Inspektor Richtung, Typ, Beschriftung und Darstellung bearbeiten. Die Beziehungen in den ausgewählten Agentenkontext aufnehmen.

**Type:** task

**Blocked by:** 01, 05

**Status:** needs-triage

## Abnahmekriterien

- [ ] Eine neue Kante kann ein gewöhnlicher Pfeil bleiben oder „blockiert“, „implementiert“, „gehört zu“ oder „hängt ab von“ ausdrücken.
- [ ] Start, Ziel und Typ sind lesbar. Richtungswechsel, Typwechsel und Entfernen des Typs erhalten Freitext und Darstellung.
- [ ] Verbindungspunkte, Farbe, Linienart und Wegführung nutzen die bestehende Canvas-Bedienung. Die Verbindung ist auch über die Kartenliste im Inspektor erreichbar.
- [ ] Rückgängig, Wiederholen, Vorlagen und erneutes Öffnen erhalten die Beziehung. Freitext wird nie als Typ interpretiert. Unbekannte Erweiterungsfelder bleiben erhalten.
- [ ] Der Agent erhält nur Beziehungen mit zwei bestätigten Endpunkten. „A blockiert B“ und „B hängt ab von A“ ergeben dieselbe Voraussetzung. Die Vorschau zeigt die tatsächliche Richtung.
- [ ] Änderungen an der Zeichenfläche lösen keine ungeprüften Änderungen an verknüpften Tickets oder Sessions aus.

## Comments

[Clickdummy](../../whiteboards/prototype/bibliothek/clickdummy.html#relations) · [Kantenmodell](../../../src/shared/canvas/model.ts) · [Änderungen](../../../src/shared/canvas/edit.ts) · [Stilauswahl](../../../src/renderer/src/canvas/style-choices.ts)

Den bestätigten Abgleich mit dem Feature Backlog behandelt [13](13-backlog-abgleich.md). Offen ist der genaue Speicherort des Typs in JSON Canvas.
