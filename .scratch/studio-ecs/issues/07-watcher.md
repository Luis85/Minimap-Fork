# 07: Watcher und Abonnements bilanzieren

**What to build:** Jede Registrierung nennt Quelle, Lebensdauer, Besitzer, Filter, letzte Meldung und Abmeldung. Gemeinsame Dateiüberwachung und ihre Verbraucher bleiben unterscheidbar.

**Type:** task

**Plan:** [Entscheidungen D8, D11](../spec.md#bedienung) · [Arbeitsvertrag und PR-Abgleich](../specs/autopilot.md) · [Prüfwege](../../projektkarte/prototype/projektkarte/README.md) · [App, Kern und Plugins](../../architecture/specs/plugin-app-core.md)

**Blocked by:** 05, 06

**Status:** needs-info

## Umsetzungsschnitt

Am vorhandenen FileWatcher-Port und dessen Verbrauchern instrumentieren. Einen Ordner mit zwei Verbrauchern öffnen und in beiden Reihenfolgen schließen. Einen gemeinsam genutzten Wächter liefert #288. Abos und Timer nach Eigentümer zählen.

Den durch prozesse-und-zusammenbau/13 identifizierten gemeinsamen Wächter verwenden. Zwei Verbraucher und ein abgemeldeter Listener sind getrennt auszuweisen. Die gemeinsame Prüfung und die Rechteentscheidung sind über 05 vorgeschaltet.

## Abnahmekriterien

- [x] Zwei Verbraucher desselben Ordners verwenden einen Wächter. Nach Entfernen des letzten Verbrauchers verbleiben keine Listener oder Timer.
  - Prüfung: critical · Nach Abmeldung aller Verbraucher bleibt kein Timer aktiv · manual
  - Beleg: test · watch-hub.test.ts prüft beide Schließfolgen am gemeinsamen Wächter. Die Live-App zeigte workflow.config und workflow.board am selben Wächter. · f14ae56d1
- [ ] Dateiwächter, Polling, Timer, Observer und reaktive Abos sind getrennt zählbar. Nicht zugeordnete Fundstellen erscheinen als offene Zuordnung.
  - Prüfung: critical · Unzugeordnete Stellen haben einen eigenen Filter · manual
- [ ] Der folgende Prüfweg ist mit Stand, Ergebnis und verbleibenden Grenzen dokumentiert.
  - Prüfung: review · Zehn Öffnungs- und Schließzyklen mit gezählten Registrierungen, Doppellieferung und Quelle ohne Zugriff · manual

## Comments

22.12.2026 · [CI f14ae56d1](https://github.com/MichaelKayos/Minimap/actions/runs/50976425826) bestanden. Lokaler Gesamtcheck mit einem Timeout in EnvironmentView.drawer.test.ts:94 (`Test timed out in 5000ms`). Im Nachlauf 16 von 16 bestanden, betroffener Fall 1438 ms. Änderungsaudit mit zusammengeführter Abdeckung bestanden. [Frühere Fehler und Korrekturen](../../studio-ecs/research/integration-292.md#prüfprotokoll).

22.12.2026 · Der vorhandene Verteiler bilanziert Dateiwächter und deren Verbraucher je Umgebung einschließlich letzter Meldung und Abmeldung. Andere Abonnements, Timer und Polling bleiben offen. [Prüfweg und Grenzen](../research/integration-292.md).

21.12.2026 · [Der gemeinsame Verteiler](../../../src/main/environment/watch-hub.ts) aus architecture/137 ist vorhanden. Alle elf Fälle in watch-hub.test.ts bestanden. Der Anschluss an die erlaubten Ereignisse aus 05 bleibt offen.

21.12.2026 · Zurückgestellt. #288 muss den gemeinsamen Dateiwächter 137 liefern. Titel und Pfad nach Integration prüfen.
