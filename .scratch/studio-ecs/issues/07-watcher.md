# 07: Watcher und Abonnements bilanzieren

**What to build:** Jede Registrierung nennt Quelle, Lebensdauer, Besitzer, Filter, letzte Meldung und Abmeldung. Gemeinsame Dateiüberwachung und ihre Verbraucher bleiben unterscheidbar.

**Type:** task

**Plan:** [Studio für interaktive Produktmodelle](../spec.md) · [Prüfwege](../../projektkarte/prototype/projektkarte/README.md)

**Blocked by:** 05, 06

**Status:** needs-triage

## Abnahmekriterien

- [ ] Zwei Verbraucher desselben Ordners verwenden einen Wächter. Nach Entfernen des letzten Verbrauchers verbleiben keine Listener oder Timer.
  - Prüfung: critical · Nach Abmeldung aller Verbraucher bleibt kein Timer aktiv · manual
- [ ] Dateiwächter, Polling, Timer, Observer und reaktive Abos sind getrennt zählbar. Nicht zugeordnete Fundstellen erscheinen als offene Zuordnung.
  - Prüfung: critical · Unzugeordnete Stellen haben einen eigenen Filter · manual
- [ ] Der folgende Prüfweg ist mit Stand, Ergebnis und verbleibenden Grenzen dokumentiert.
  - Prüfung: review · Zehn Öffnungs- und Schließzyklen mit gezählten Registrierungen, Doppellieferung und Quelle ohne Zugriff · manual

## Comments
