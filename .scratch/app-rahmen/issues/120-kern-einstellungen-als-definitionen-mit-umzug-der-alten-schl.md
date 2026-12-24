# 120: Kern-Einstellungen als Definitionen, mit Umzug der alten Schlüssel

**What to build:** Die Einstellungen des Kerns (`CORE_SETTINGS`) werden Definitionen der Schicht; die alten Schlüssel wandern einmal vorwärts in den Namensraum ihres Besitzers.

**Type:** task

**Blocked by:** 118, 116, 119

**Status:** needs-info — wartet auf die Einordnung der Profildateien (116)

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 7 · Entscheidungen 82, 106

**Anforderungen:** A14, A15, A28

## Abnahmekriterien

- [ ] Jede Einstellung, die die Einordnung als Einstellung führt, hat eine Definition; `settings.json` hält danach keinen Zustand der Oberfläche mehr.
  - Prüfung: standard · Test gegen die Tabelle der Einordnung · manual
- [ ] Der Umzug läuft einmal, mit Sicherung der alten Datei; ein zweiter Lauf ändert nichts, und ein Abbruch mittendrin lässt die alte Datei gültig (A28).
  - Prüfung: critical · Test mit Profilen alter Form unter `fixtures/` und einem Abbruch · manual
- [ ] Kein Wert geht verloren: Jeder Schlüssel des alten Profils hat danach denselben Wert unter seinem neuen Namen.
  - Prüfung: critical · Test vergleicht vor und nach dem Umzug · manual
- [ ] Kern-Erweiterungen, die heute `core.settings` halten, lesen und schreiben über die Schicht.
  - Prüfung: standard · Bestehende Tests dieser Erweiterungen laufen · manual

## Comments
