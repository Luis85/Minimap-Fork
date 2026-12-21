# 33: Gemeinsamer Operationskatalog für ECS

**What to build:** Der Katalog nach PR #280 beschreibt Modellzugriff, Definitionen, Einträge, Darstellung, Simulation, Ereignisse und Pakete. Alle Zugänge nutzen dieselben Handler.

**Type:** task

**Plan:** [Studio für interaktive Produktmodelle](../spec.md) · [Prüfwege](../../projektkarte/prototype/projektkarte/README.md)

**Blocked by:** 02, 04, 08

**Status:** needs-triage

## Abnahmekriterien

- [ ] Jede Operation hat versionierte Schemas für Ein- und Ausgabe, feste Fehlergründe, Seiteneffekte, Rechte und Verhalten ohne Fenster. Ein fehlender Handler fällt beim Bau auf.
  - Prüfung: critical · Das Fehlen eines Handlers lässt die Vollständigkeitsprüfung scheitern · manual
- [ ] Eine Anfrage ohne Berechtigung gibt keine privaten Metadaten preis. Doppelte Aufträge und veraltete Revisionen erzeugen keine zweite Wirkung.
  - Prüfung: critical · Beide Wiederholungen zusammen ergeben eine Wirkung · manual
- [ ] Der folgende Prüfweg ist mit Stand, Ergebnis und verbleibenden Grenzen dokumentiert.
  - Prüfung: review · Generierte Vollständigkeitsprüfung und Vertragstests mit unbekannter Operation und fehlendem Fenster · manual

## Comments
