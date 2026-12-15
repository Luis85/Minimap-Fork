# 03: Diff-Ansicht im Feld

**What to build:** Ein Klick auf eine Datei in „Geänderte Dateien“ oder „Offene Änderungen“ der Worktree-Ansicht öffnet ihren Diff im Feld der Vorschau, mit Umschalter „Diff | Datei“, Navigation durch die Dateien und „Datei akzeptieren“ je Datei.

**Type:** task

**Blocked by:** 02, verified-delivery/02

**Status:** needs-triage

## Abnahmekriterien

- [ ] Die Prüfung und die Git-Leiste verwenden denselben Feldkopf aus `GitDiffPane.vue` mit `pane-bar.css` und dieselbe `GitDiffTable.vue` (Q21). Gleiche Hunks zeigen dieselben Nummern, Zeichen, Farben und Bezeichnungen für Screenreader. Prüfnotizen und aufklappbare Abschnitte ergänzen die Tabelle, ohne die Git-Leiste zu verändern.
- [ ] Der Diff zeigt Zeilennummern alt und neu, `+` und `−` als Zeichen vor der Zeile (Farbe nur zusätzlich) und eingeklappte unveränderte Abschnitte mit „n Zeilen“ zum Aufklappen.
- [ ] Im Kopf: Pfad, Art als Wort („geändert“, „neu“, „gelöscht“, „umbenannt: alt → neu“), Zeilen dazu und weg, „Datei n von m“ mit Vor und Zurück (auch per Tastatur), Umschalter „Diff | Datei“.
- [ ] „Datei akzeptieren“ ist so hoch wie der Umschalter „Diff | Datei“. Die Liste zeigt „n von m akzeptiert“. Die Akzeptanz kann zurückgenommen werden und erlischt bei geändertem Diff. Sie gilt nur für die Dateiversion im jeweiligen Ticket.
- [ ] Gründe als Wort ohne erklärende Sätze („Zu groß“, „Binärdatei“, „Nicht lesbar“, „Basis unbekannt“), beim Lesen „Wird gelesen …“ mit Kreis.
- [ ] Bedienbar mit Tastatur und Screenreader (Zeilenart wird vorgelesen); UI-Texte nur aus dem Katalog (de, en).
- [ ] Unit-Tests für die Komponente und die reine Aufbereitung; ein E2E-Fall in den Worktree-Fällen.
- [ ] Auf schmalen Flächen startet die Dateiliste eingeklappt (Q25). „Dateien“ öffnet sie. Position und beide Navigationsknöpfe bleiben auch bei geschlossener Liste sichtbar.
- [ ] „Datei akzeptieren“ öffnet die nächste noch nicht akzeptierte Datei in der gefilterten Reihenfolge und behält den Tastaturfokus. Die Suche beginnt am Listenende wieder vorn. Ohne offenen Treffer bleibt die Datei sichtbar. „Rückgängig“ führt zur zuvor akzeptierten Datei (Q70).
- [ ] „Dateien filtern …“ durchsucht Dateinamen und Pfade einschließlich alter Namen bei Umbenennung. Die Suche ignoriert Großschreibung. Die Liste zeigt Trefferzahl und Leerzustand, die Navigation durchläuft nur Treffer. Esc leert die Suche (Q28).

## Comments
