# Page Widgets

**Stand:** 25. Dezember 2026, Ideation, erste Fassung. Nur der Abschnitt „Vom Nutzer gesagt“ ist entschieden. Alles andere ist Vorschlag oder Frage.

## Vom Nutzer gesagt

1. Jede Ansicht bekommt vier Bereiche für Widgets: links, rechts, oberhalb und unterhalb ihres Hauptinhalts.
2. In einem Bereich legt der Nutzer Widgets in einem Raster ab.
3. Zweck: Der Nutzer richtet sich seine Ansichten selbst weiter ein.
4. Das Feature bleibt in Ideation und kommt erst nach dem gesamten Umbau.

## Wie es zum App-Rahmen steht

Der Plan [App-Rahmen als reine Hülle](../../oberflaechen-architektur/specs/app-rahmen-als-huelle.md) hat eine geschlossene Menge von Regionen (A2) und ein Register der Ansichten (A3). Vorschlag:

- **Widget-Bereiche sind keine neuen Regionen.** Sie gehören zur Ansicht und liegen innerhalb der Fläche, die ihre Region ihr gibt. Die Menge der Regionen bleibt geschlossen, die rechte Leiste bleibt, was sie ist.
- **Ein Widget wäre eine eigene Art von Beitrag** neben der Ansicht, als Daten in einem Manifest (A20) und erst geladen, wenn es zu sehen ist (A9).
- **Fällt ein Widget aus,** bleibt der Hauptinhalt bedienbar; die Gründe wären dieselben wie bei einer Ansicht (A18).

**Für den Entwurf der Rahmen-Tickets 12 bis 15:** Nichts daran muss sich wegen dieser Idee ändern. Hilfreich ist nur, wenn der Ansichts-Vertrag nicht annimmt, dass der Hauptinhalt einer Ansicht immer ihre ganze Fläche füllt.

## Name

`GLOSSARY.md` führt „Widget“ heute als zu meidendes Wort für die **Ansicht**. Für diese Idee braucht es einen eigenen Eintrag. Er entsteht erst, wenn die Idee weitergeht.

## Offene Fragen

1. Gilt „jede Ansicht“ auch für schmale Ansichten in den Leisten und für Felder, oder nur für Seiten im Hauptbereich?
2. Woher kommen die Widgets: nur aus Minimap, aus Erweiterungen, auch von Agenten gebaut?
3. Gilt eine Einrichtung je Ansicht, je Projekt oder überall, und nur auf diesem Rechner?
4. Was geschieht, wenn der Platz nicht reicht?
