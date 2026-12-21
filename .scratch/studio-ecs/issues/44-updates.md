# 44: Paketupdates und Rückkehr verwalten

**What to build:** Die Bibliothek vergleicht installierte, neue und angepasste Fassungen. Die Projektbindung verweist auf eine feste Version, lokale Rechte bleiben lokal.

**Type:** task

**Plan:** [Studio für interaktive Produktmodelle](../spec.md) · [Prüfwege](../../projektkarte/prototype/projektkarte/README.md)

**Blocked by:** 43

**Status:** needs-triage

## Abnahmekriterien

- [ ] Neue Rechte und Migrationen sind vor der Aktivierung sichtbar. Laufende Arbeit bleibt an der bisherigen Fassung. Abbruch erhält Daten und Rechte.
  - Prüfung: critical · Bei Abbruch bleibt die bisherige Fassung aktiv · manual
- [ ] Rückkehr prüft Datenkompatibilität und stellt bei Bedarf die gesicherte Fassung wieder her. Eine entfernte Version bleibt in historischen Verweisen benannt.
  - Prüfung: critical · Der alte Stand öffnet sich mit passender Datenfassung · manual
- [ ] Der folgende Prüfweg ist mit Stand, Ergebnis und verbleibenden Grenzen dokumentiert.
  - Prüfung: review · Aktualisierung mit eigener Variante, gescheiterter Migration und Wiederanlauf · manual

## Comments
