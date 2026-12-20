# 06: Minimap liest, beobachtet und bearbeitet ENVIRONMENT.md

**What to build:** Minimap liest `ENVIRONMENT.md` der Umgebung ([ADR 0038](../../../docs/adr/0038-environment-md-beschreibt-und-konfiguriert-die-umgebung.md)), hält den Stand je Fenster aktuell und lässt die Felder in Einstellungen › Ordner bearbeiten oder die Datei anlegen, immer erst nach dem Diff.

**Type:** feature

**Status:** ready-for-agent

## Umfang

- Lesen der Frontmatter mit Valibot je Feld (`version`, `name`, `docs`, `backlog`, `setup`): Ein ungültiges Feld gilt als nicht gesetzt, die übrigen bleiben; unbekannte Schlüssel bleiben unbeachtet. Ohne Frontmatter, unlesbar, mit Alias, anderer Fassung, zu groß oder als Verweis nach außen ist die Datei *ungültig*.
- Stand als Wort: *fehlt*, *gültig*, *teilweise ungültig*, *ungültig* (mit Grund).
- Beobachten je Fenster mit dem Wächter, nur der Wurzelordner, Tiefe 0, nur diese Datei; ein älterer Stand (`revision`) zählt in der Oberfläche nicht.
- Bearbeiten: Name, Backlog, Dokumente und Einrichten (eine Zeile je Befehl) in Einstellungen › Ordner; „Speichern …“ und „Anlegen …“ zeigen den Diff, geschrieben wird nach Bestätigung gegen den gelesenen Stand. Ändern lässt Text, unbekannte Schlüssel, Kommentare, Reihenfolge, BOM und Zeilenenden stehen. Anlegen überschreibt nie; der Vorschlag nimmt den Ordnernamen und nennt nur Dokumente und Backlog, die es gibt.
- „Öffnen“ zeigt die Datei im Editor.
- `setup` wird nur gezeigt, nie ausgeführt. Was die Felder sonst steuern (etwa `backlog` neben `root` in `.minimap/workflow.json`), ist nicht Teil dieses Tickets.

## Abnahmekriterien

- [ ] Lesen und Schreiben der Frontmatter sind reine Funktionen mit Tests: je Feld ungültig, Probleme der Datei, Rundlauf ohne Änderung am übrigen Text, BOM und CRLF.
- [ ] Der Hauptprozess meldet den Stand beim Beobachten und nach einer Änderung; ein zweites Beobachten beendet das erste; Schreiben gegen einen anderen Stand ergibt `changed`, Anlegen über eine vorhandene Datei `exists`, ungültige Felder und eine unlesbare Frontmatter schreiben nichts.
- [ ] Einstellungen › Ordner zeigt Stand als Wort, Felder und Knöpfe; ohne Klick im Diff geht kein Schreiben hinaus; ein Stand von außen ersetzt einen geänderten Entwurf nicht.
- [ ] Texte nur aus dem Katalog, deutsch und englisch; Filter der Einstellungen findet die Felder.
- [ ] `npm run check:fast`, `npm run quality:change` und die CI des Pull Requests sind grün.

## Comments

**20. Dezember 2026, lokal:** Typprüfung (Oberfläche, Hauptprozess, Skripte, E2E) und oxlint bestanden; ESLint der neuen Dateien ohne Befund; `quality:change` ohne Befund in 40 Dateien. Unit-Tests der berührten Bereiche (IPC, Vertrag, Kataloge, Einstellungen, ENVIRONMENT.md) 2771 bestanden; rot war nur `extension-trust` (Datei-Link unter Windows ohne Entwicklermodus, `EPERM`, auch auf `main`), jetzt mit Ordner-Verweis (Junction unter Windows) grün. Die Kriterien hake ich nach der grünen CI ab.
