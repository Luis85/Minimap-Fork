# 20: Dienste, Git und Kompensation absichern

**What to build:** Befehle, Skripte, Git, Dateien, Netzwerk und Benachrichtigungen zeigen Ziel, Rechte, Isolation, Kostenrahmen und konfigurierten Rückweg.

**Type:** task

**Plan:** [Studio für interaktive Produktmodelle](../spec.md) · [Prüfwege](../../projektkarte/prototype/projektkarte/README.md)

**Blocked by:** 17, 18

**Status:** needs-triage

## Abnahmekriterien

- [ ] Eine entzogene Freigabe stoppt vor der Außenwirkung. Vorschau, Export und Journal enthalten keine Geheimniswerte.
  - Prüfung: critical · Widerruf vor Versand führt zu null Anfragen · manual
- [ ] Nach unklarem Ausgang findet keine automatische Wiederholung statt. Kompensation erfordert eine konfigurierte Gegenaktion mit Vorschau.
  - Prüfung: critical · Unklarer Ausgang hält den Auftrag an · manual
- [ ] Der folgende Prüfweg ist mit Stand, Ergebnis und verbleibenden Grenzen dokumentiert.
  - Prüfung: review · Testadapter für Dienst, HTTP und Git mit Zeitüberschreitung und Widerruf zwischen Planung und Ausführung · manual

## Comments
