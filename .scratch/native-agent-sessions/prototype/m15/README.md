# M15 · Interaktiver Clickdummy

[Impeccable-Review und Nachprüfung](review.md) · 16. Dezember 2026

## Erneute Sichtprüfung D42–D45

Die Wege 02–05, 07 und 09 sind visuell angenommen. Die folgenden vier Beispiele prüfen die [Ergänzungen](../../specs/m15-entscheidungen.md) separat.

- [01 · Leerer Stand](clickdummy.html#1) · Rechts ist zunächst kein Balken sichtbar. Über „Aufgabe anlegen“ die erste Aufgabe hinzufügen und die Zählung prüfen.
- [06 · Direkte Entscheidung](clickdummy.html#6) · „Meine behalten“ wirkt sofort und lässt sich rückgängig machen. „Andere übernehmen“ erzeugt direkt eine Version. „Kombinieren“ öffnet den Entwurf.
- [08 · Drei Fassungen](clickdummy.html#8) · Erst exportieren, dann das Ziel lokal ändern und denselben Abschnitt über „Externe Bearbeitung simulieren“ ändern. Den Import prüfen. Pro Konflikt eine Fassung wählen oder kombinieren. Die Aktion unten bestätigt erst den gesamten Abgleich. Bei Abbruch bleibt die bisherige Fassung erhalten.
- [10 · Löschbestätigung](clickdummy.html#10) · Einen Beispielstand endgültig löschen und den Namen im kurzen Hinweis prüfen.

## Rundgang

[Clickdummy öffnen](clickdummy.html) oder direkt zum [Rundgang](clickdummy.html#rundgang). Im lokalen Checkout genügt ein Doppelklick auf die HTML-Datei. Der Browser lädt die Designvariablen, Schriften und das Logo aus dem Repository. Die Ribbon-Symbole stammen aus AppIcon.vue. Es ist kein Server nötig.

Der deutschsprachige Prototyp zeigt die [M15-Beschlüsse](../../specs/m15-entscheidungen.md) mit Beispieldaten. Er ist vom Anwendungscode getrennt. Zur Prüfung der Bedienwege sind mehrere Zustände absichtlich vorbelegt. Alle Änderungen gelten im aktuellen Browserfenster bis zum Neuladen. Für einen frischen Beispielbestand „Zurücksetzen“ wählen. Direkteinstiege beim Öffnen der Datei verwenden, innerhalb der Demo über „Rundgang“ wechseln.

| Weg | Zum Ausprobieren |
| --- | --- |
| [01 · Anlegen](clickdummy.html#1) | Vorlage und Namen wählen. Ein Ziel ändern, Aufgabe priorisieren und eigenen privaten Abschnitt anlegen. |
| [02 · Projekt](clickdummy.html#2) | Zwischen Minimap-Worktrees wechseln, dann den getrennten Atlas-Bestand öffnen. |
| [03 · Session](clickdummy.html#3) | Aktivieren, anschließend den ersten Auftrag senden. Über den Namen im Eingabefeld das Schreibziel wechseln. |
| [04 · Quellen](clickdummy.html#4) | App-Architektur verknüpfen, Version festlegen und einzelne Inhalte aus Atlas nachladen. |
| [05 · Rechte](clickdummy.html#5) | Zugriff und Export getrennt einstellen, dauerhafte Leserechte erteilen und eine Sessionfreigabe widerrufen. |
| [06 · Änderungen](clickdummy.html#6) | Einen Vorschlag annehmen und den Konflikt mit einer eigenen Kombination auflösen. |
| [07 · Versionen](clickdummy.html#7) | Meilenstein benennen, zwei Fassungen vergleichen und einen Abschnitt wiederherstellen. |
| [08 · Markdown](clickdummy.html#8) | Export bestätigen, „Markdown“ erneut öffnen, externe Änderung simulieren und importieren. Für einen Konflikt davor denselben Abschnitt im lokalen Editor ändern. |
| [09 · Kontext](clickdummy.html#9) | Messwert und Sitzungszustand variieren, Verdichtung oder Übergabe in einen neuen Chat ausprobieren. |
| [10 · Lebenszyklus](clickdummy.html#10) | Pausieren, Ergebnis prüfen, fortsetzen und Abschluss bestätigen. Über das Statuswort archivieren, wiederherstellen oder löschen. |

Das Ribbon öffnet Arbeitsstände und Sessions. Titelzeile und Statusleiste schalten die Seitenelemente. Der rechte Bereich wechselt zwischen Kurzansicht, Git, Terminal, Studio und Session. Bei schmalen Fenstern liegen die Seitenbereiche über dem Inhalt. Escape schließt Dialoge. Strg oder Cmd und Eingabe senden einen Demoauftrag.

## Grenzen

Der Clickdummy simuliert Entscheidungen und sichtbare Ergebnisse. Er hat keinen Zugriff auf echte Sessions, Git, Nutzdateien, Konten, Modelle, MCP oder die Datenbank. Die Markdown-Simulation vergleicht Text pro Abschnitt. Der gezeigte Pfad, die Messwerte und Anbieterfähigkeiten sind Beispiele. Weitere Anwendungsbereiche sind als Rahmen angedeutet. Gleichzeitige Schreiber, Neustartfestigkeit, Berechtigungsschutz und Anbieterkompatibilität brauchen gesonderte technische Nachweise.
