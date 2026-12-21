# 38: Einträge anlegen, bearbeiten und löschen

**What to build:** Die Detailseite erzeugt aus dem Schema Formulare und Befehle zum Anlegen, Lesen, Bearbeiten und Löschen. Bestehende Fachobjekte verwenden ihre eigenen Schreibwege.

**Type:** task

**Plan:** [Studio für interaktive Produktmodelle](../spec.md) · [Prüfwege](../../projektkarte/prototype/projektkarte/README.md)

**Blocked by:** 33, 37

**Status:** needs-triage

## Abnahmekriterien

- [ ] Eine Nutzerin legt eine Anfrage an, ändert die Frist und öffnet sie nach Neustart im Index. Abbruch lässt Werte, Auswahl und Zähler unverändert.
  - Prüfung: critical · Neuöffnen zeigt den geänderten Wert mit gleicher ID · studio
- [ ] Löschen zeigt betroffene Verweise und verlangt Bestätigung. Bei Konflikt bleibt die Eingabe erhalten. Nicht erlaubte Aktionen sind mit Grund gesperrt.
  - Prüfung: critical · Eine abgebrochene Löschung erhält Eintrag und Verweise · studio
- [ ] Der folgende Prüfweg ist mit Stand, Ergebnis und verbleibenden Grenzen dokumentiert.
  - Prüfung: review · Journey für alle vier Aktionen über Studio und Katalog mit veraltetem Stand, Pflichtfeld und Löschabbruch · studio

## Comments
