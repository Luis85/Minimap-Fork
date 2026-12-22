# Über das Git-Kontrollzentrum lesen und lokale Änderungen bestätigen

Erweitert [ADR 0022](0022-git-leiste-liest-und-schreibt.md) für die optionale Hauptseite. Die feste Git-Erweiterung besitzt weiterhin die Adapter und den Zugriff auf den Checkout. Der Schalter entfernt die Oberfläche. Er ist keine Berechtigung für fremde Erweiterungen.

## Verlauf und Vorschau

Der bisherige Verlauf der Leiste behält seine erste Elternlinie. Mit expliziter Auswahl liest die Hauptseite einen begrenzten topologischen Ausschnitt über alle Referenzen, HEAD, einen vollständigen Branch-, Remote- oder Tag-Namen oder eine hexadezimale Commit-ID. Git filtert vor der Begrenzung nach Autor, Nachricht, Zeitraum und wörtlichem Pfad. Eine Pfadsuche über eine einzelne Linie darf Umbenennungen verfolgen.

Erlaubt sind außerdem for-each-ref, ls-tree, ls-files für ignorierte Dateien, cat-file für Blobs aus Baum und Index, blame, merge-base und diff zwischen zwei Revisionen. Keine Shell, keine freien Argumentlisten, keine externe Diff-Anwendung, kein Nachladen fehlender Objekte. Die Arbeitskopie liest der vorhandene begrenzte Dateizugriff. Binäre Inhalte und Überschreitungen müssen als solche oder als nicht verfügbar erkennbar sein.

## Lokale Aktionen

Der bestehende Aktionsdienst reserviert Arbeitskopie und Repository. Branch, Tag, Umbenennung des aktiven Branches, Stash ausgewählter Dateien, Cherry-pick, Revert, Merge, Rebase und Soft oder Mixed Reset sind manuelle Einzelaktionen. Der Hauptprozess prüft HEAD, Branch und laufende Operation vor der Rückfrage und erneut vor dem Start. Zum Bearbeiten der Historie muss der Benutzer auf einem sauberen Branch stehen. Kein Hard Reset, kein automatisches Stash, kein Push oder Wechsel beim Betrachten. Die Rückfrage nennt Ordner, Branch, Ausgangspunkt und das konkrete Ziel. Weiter, Abbruch und Überspringen sind an Git-Marker gebunden. Externe Git-Prozesse bleiben möglich. Eine Prüfung ist keine Sperre gegen diese Prozesse. Die Ausnahmen der manuellen Aktionen gelten nicht für Agenten und Workflows.

## Teilweises Vormerken

Nur ein vollständiger Textdiff einer vorhandenen regulären Datei mit gleichem Modus ist geeignet. Git liefert den Diff noch einmal. Weicht er ab, entfällt der Auftrag. Die Auswahl besteht aus einem Abschnitt und geänderten Zeilen. Der Hauptprozess baut den Patch aus dem frisch gelesenen Diff und den gewählten Zeilennummern. Ein privates temporäres Verzeichnis nimmt ihn für git apply mit --cached, --recount und bei Bedarf --reverse auf. Der Vorgang ändert den Index und lässt die Arbeitsdatei stehen.
