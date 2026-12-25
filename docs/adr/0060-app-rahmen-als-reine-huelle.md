# Der App-Rahmen ist eine Hülle, Bereiche melden Ansichten an

25. Dezember 2026 · Vorgeschlagen; gilt mit dem Urteil zu G5. Plan: [App-Rahmen als reine Hülle](../../.scratch/oberflaechen-architektur/specs/app-rahmen-als-huelle.md), dort die Entscheidungen 1, 2, 17 bis 19, 26, 36, 40, 58, 66, 83, 88 und 90. Ergänzt [ADR 0021](0021-eine-plugin-api-fuer-kern-und-nutzer.md) und lässt [ADR 0049](0049-tabs-im-hauptbereich.md) unverändert.

**Ausgangslage.** Der Rahmen (Titelzeile, Leisten, Felder, Tabs, Statusleiste) importiert die Fachbereiche direkt, am 25. Dezember 2026 an 356 Stellen. Eine neue Ansicht in Feld und rechter Leiste ändert neun Dateien des Rahmens und zwei der Host-API. Kern-Erweiterungen wie Git und die Inbox melden sich an, Sessions, Terminal, Board, Explorer und Einstellungen nicht. Der Versuch mit dem Terminal, dem schwersten Fall, ist bestanden: Es zieht zwischen Kachel, Feld und rechter Leiste um, ohne neu aufzubauen und ohne eine Datei im Rahmen, die es kennt.

**Entscheidung.**

- **Der Rahmen importiert keinen Bereich.** Er kennt Regionen, Ansichtsregister und Navigation. Kernbereiche werden feste Kern-Erweiterungen wie Git. „Fest“ heißt nicht abschaltbar, nicht „außerhalb der API“ (schärft Q11 im Plan Erweiterungen).
- **Regionen sind eine geschlossene Menge:** Ribbon, linke Leiste, Hauptbereich, rechte Leiste, Statusleiste, Titelzeile, Überlagerungen, Stapel des Fensters. Das Raster ist eine Ansicht der Sessions, keine Region.
- **Eine Ansicht hat eine Typ-ID `<erweiterung>.<name>` und steht im Register.** Eine Region zeigt sie nur über ID und Angaben. Das Register löst `pages`, `pageAside`, `paneKinds`, `sidebarLists` und `rightBars` ab.
- **Ansicht und Rahmen sprechen nur über einen Vertrag:** Fokus, Esc, Verlauf, Titel, Statuswort, Ansage, Rückfrage beim Schließen. Eine Ansicht nutzt keine Stores des Rahmens, sondern eine schmale API.
- **Ersetzt wird je Ansicht, nie eine ganze Region,** und nur, wenn die Ansicht sich ersetzbar erklärt.
- **Was nur ein Bereich liest, wird eine Fähigkeit** dieses Bereichs und verlässt die Host-API.
- **Der Vertrag `stored-layout` wird offen.** Der Hauptprozess speichert weiter nur. Was niemand mehr anmeldet, bleibt erhalten und steht als „nicht verfügbar“ da.
- **Die Invarianten der Sessions gehören den Sessions,** nicht dem Rahmen. Der Rahmen setzt nur „ein Zuhause je Inhalt“ durch.
- **Jede Stufe meldet zuerst an und zieht dann um:** Die Kern-Erweiterungen entstehen als Hülle, melden die Ansichten je Region an, und erst danach ziehen Stores, Composables und Dialoge um.

**Verhältnis zu ADR 0021.** Kern und Nutzer nutzen weiter dieselbe API; Ansichten, Ersetzen und Beiträge je Region lassen sich als Daten in einem Manifest ausdrücken. Vier Teile sind benannte Ausnahmen und nur für Kern-Erweiterungen:

| Ausnahme | Umfang |
| --- | --- |
| Behälter der Titelzeile | nur Remote Control, Schalter des Whiteboards, Aufmerksamkeit |
| Behälter für den Stapel des Fensters | nur die Freigabe-Anfragen |
| Liste `windowParts` für Teile ohne offene Umgebung | heute Whiteboard und Konten |
| Fähigkeiten, die dieser Umbau anlegt | anbieten darf nur der Kern; die fünf schon offenen bleiben offen |

**Rücknahme.** Punkt 5 der Entscheidung vom 18. Dezember 2026 ([Plan Erweiterungen](../../.scratch/erweiterungen/spec.md), „Keine Behälter `titleBarItems`“) gilt nicht mehr für Kern-Erweiterungen und das, was heute in der Titelzeile steht. Neue Knöpfe bleiben dort ausgeschlossen, für Nutzer-Erweiterungen gilt der Punkt weiter. Die Knöpfe „Interview“ kommen nicht zurück.

**Verhältnis zu ADR 0049.** ADR 0049 gewinnt. „Verdeckt montiert bleiben“ ist ein Wunsch der Ansicht: Gezeichnet werden höchstens der vordere Tab und der zuletzt gezeigte Workspace-Tab. Jeder Inhalt hat ein Zuhause, ein Wechsel des Tabs fragt nie, erst Schließen fragt.

**Warum.** Ein neuer Bereich soll den Rahmen nicht ändern, und viele Änderungen sollen nebeneinander entstehen, ohne sich in denselben Dateien zu treffen (Treiber 2 und 3 der [Zielarchitektur](../architecture.md#zielarchitektur)).

**Verworfen.**

- **Nur die bestehenden Behälter nutzen:** Sie können dieselbe Ansicht nicht in zwei Regionen zeigen, keine Lebensdauer erklären und nicht ersetzen.
- **Ganze Regionen übernehmen lassen:** Eine Erweiterung könnte Fokus, Esc und Verlauf der ganzen App brechen.
- **Titel und Status als Ereignis der Komponente:** Ein Inhalt, den niemand zeichnet, meldet nichts; Liste und Ansage brauchen ihn aber.
- **Nichts ändern:** Jeder Einhängepunkt nach Maß ändert weiter die Host-API.

**Folgen.**

- `definePlugin` und `defineRendererPlugin` ändern sich; jede Änderung steht in `docs/breaking-changes.md`.
- Wer etwas in Titelzeile, Stapel oder `windowParts` stellen will, braucht eine neue Entscheidung.
- Bis Stufe 7 bestehen alter und neuer Weg nebeneinander. Die Ausgangslisten unter `scripts/quality/app-frame/` zeigen den Rest und werden nur kürzer.
- Nach Stufe 3 entscheidet der Nutzer, ob der Umbau weitergeht. Beim Parken bleiben Register und Grenze nutzbar, die Bereiche der Stufe 5 blieben, wo sie sind.
- Zurück geht es bis dahin ohne Verlust gespeicherter Daten: Die App schreibt weiter die heutigen Namen von Seiten und Feldarten.
